import * as monaco from "monaco-editor";
import { SAMPLE } from "./sampleWorkflow";

/**
 * The Monaco construction options both hosts use (minus the shadow-specific
 * overflow-widget wiring, which each host adds). Shared so the React and Lit
 * hosts stay identical.
 */
export const EDITOR_OPTIONS: monaco.editor.IStandaloneEditorConstructionOptions =
  {
    value: SAMPLE,
    language: "yaml",
    theme: "ow-dark",
    automaticLayout: true,
    minimap: { enabled: false },
    fontSize: 13,
    tabSize: 2,
    scrollBeyondLastLine: false,
    padding: { top: 12, bottom: 12 },
    // pop suggestions as you type (incl. in YAML values), not only on Ctrl+Space
    quickSuggestions: { other: true, comments: true, strings: true },
  };

/**
 * Mounting Monaco inside a Shadow DOM — the integration the Quarkus Flow Dev UI
 * needs (the editor is embedded as a Web Component with `attachShadow`).
 *
 * Two things must be handled or Monaco misbehaves inside a shadow root:
 *
 *   1. STYLES. Monaco injects its CSS into `document.head` /
 *      `document.adoptedStyleSheets`, which do NOT cross the shadow boundary.
 *      Fix: mirror them into the shadow root (and keep mirroring — Monaco adds
 *      more lazily when widgets first appear).
 *
 *   2. OVERFLOW WIDGETS. The suggest (autocomplete) list and context menu can
 *      overflow the editor box. Fix: give Monaco an
 *      `overflowWidgetsDomNode` inside the shadow root + `fixedOverflowWidgets`.
 */

const HOST_STYLE = `
:host { display: block; position: absolute; inset: 0; }
.editor-root { position: absolute; inset: 0; overflow: hidden; }
.overflow-widgets { position: absolute; top: 0; left: 0; z-index: 20; }
`;

export interface ShadowEditorHandle {
  editor: monaco.editor.IStandaloneCodeEditor;
  dispose: () => void;
}

// Monaco's injected CSS is identifiable by the selectors it uses. We mirror ONLY
// these into the shadow root — NOT the whole of document.head — so the host's own
// (and the app's) styles do not leak across the boundary. This keeps the shadow
// root's encapsulation intact: only Monaco's styles come in.
const MONACO_STYLE = /\.monaco-|\.codicon|\.mtk\d|\.suggest-widget|\.view-line/;

function isMonacoStyle(el: HTMLStyleElement | HTMLLinkElement): boolean {
  if (el instanceof HTMLLinkElement) return (el.href || "").includes("monaco");
  return MONACO_STYLE.test(el.textContent || "");
}

/**
 * Mirror the stylesheets Monaco injects globally into a shadow root, and keep
 * mirroring ones added later — filtered to Monaco's own styles so host/app
 * styles never leak in. Returns a disposer that stops observing.
 *
 * Exported because it is the portable, framework-agnostic half of the fix — the
 * LitElement host (`LitMonacoEditor.ts`) reuses it verbatim on Lit's own shadow
 * root, exactly as the Quarkus Flow component would.
 */
export function mirrorGlobalStyles(shadowRoot: ShadowRoot): () => void {
  try {
    const monacoSheets = [...document.adoptedStyleSheets].filter((sheet) => {
      try {
        return [...sheet.cssRules].some((r) => MONACO_STYLE.test(r.cssText));
      } catch {
        return false;
      }
    });
    shadowRoot.adoptedStyleSheets = [
      ...shadowRoot.adoptedStyleSheets,
      ...monacoSheets,
    ];
  } catch {
    // Some engines disallow adopting sheets constructed elsewhere — ignore.
  }

  const isStyleNode = (n: Node): n is HTMLStyleElement | HTMLLinkElement =>
    n instanceof HTMLStyleElement ||
    (n instanceof HTMLLinkElement && n.rel === "stylesheet");

  const clone = (el: HTMLStyleElement | HTMLLinkElement) =>
    shadowRoot.appendChild(el.cloneNode(true));

  document.head
    .querySelectorAll<HTMLStyleElement | HTMLLinkElement>(
      'style, link[rel="stylesheet"]',
    )
    .forEach((el) => {
      if (isMonacoStyle(el)) clone(el);
    });

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      m.addedNodes.forEach((n) => {
        if (isStyleNode(n) && isMonacoStyle(n)) clone(n);
      });
    }
  });
  observer.observe(document.head, { childList: true });

  return () => observer.disconnect();
}

/**
 * Attach a shadow root to `host` and mount Monaco inside it, with the fix
 * applied. (For the LitElement host, Lit already owns the shadow root, so it
 * mounts directly and reuses `mirrorGlobalStyles` — see `LitMonacoEditor.ts`.)
 */
export function createShadowEditor(
  host: HTMLElement,
  options: monaco.editor.IStandaloneEditorConstructionOptions = EDITOR_OPTIONS,
): ShadowEditorHandle {
  const shadowRoot = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  shadowRoot.innerHTML = "";

  const baseStyle = document.createElement("style");
  baseStyle.textContent = HOST_STYLE;
  shadowRoot.appendChild(baseStyle);

  const editorRoot = document.createElement("div");
  editorRoot.className = "editor-root";
  shadowRoot.appendChild(editorRoot);

  // The `monaco-editor` class lets Monaco's widget CSS (once mirrored) apply to
  // the suggest widget it renders here.
  const overflowNode = document.createElement("div");
  overflowNode.className = "overflow-widgets monaco-editor";
  editorRoot.appendChild(overflowNode);

  const stopStyleMirror = mirrorGlobalStyles(shadowRoot);

  const editor = monaco.editor.create(editorRoot, {
    ...options,
    overflowWidgetsDomNode: overflowNode,
    fixedOverflowWidgets: true,
  });

  return {
    editor,
    dispose: () => {
      editor.dispose();
      stopStyleMirror();
    },
  };
}
