import { LitElement, html, css } from "lit";
import * as monaco from "monaco-editor";
import { setupMonacoWorkers } from "./monacoWorkers";
import { configureLanguage } from "./language";
import { wireValidation } from "./validate";
import { EDITOR_OPTIONS, mirrorGlobalStyles } from "./monacoShadow";

setupMonacoWorkers();
configureLanguage();

/**
 * Reproduces the Quarkus Flow shape from quarkus-flow#575: a `LitElement` with
 * the default shadow root that mounts an editor imperatively into it. Here the
 * editor is Monaco, mounted into Lit's own shadow root, reusing the same
 * `mirrorGlobalStyles` fix as the React host. The only difference from the React
 * host is that Lit owns the shadow root (`this.renderRoot`), so we mount into it
 * rather than calling `attachShadow`.
 */
export class OwLitEditor extends LitElement {
  static styles = css`
    :host {
      display: block;
      position: absolute;
      inset: 0;
    }
    #container {
      position: absolute;
      inset: 0;
      overflow: hidden;
    }
    .overflow-widgets {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 20;
    }
  `;

  private editor?: monaco.editor.IStandaloneCodeEditor;
  private stopMirror?: () => void;
  private stopValidation?: () => void;

  render() {
    return html`<div id="container"></div>`;
  }

  firstUpdated(): void {
    const root = this.renderRoot as ShadowRoot; // LitElement's own shadow root
    const container = root.querySelector("#container") as HTMLElement;

    const overflow = document.createElement("div");
    overflow.className = "overflow-widgets monaco-editor";
    container.appendChild(overflow);
    this.stopMirror = mirrorGlobalStyles(root);

    this.editor = monaco.editor.create(container, {
      ...EDITOR_OPTIONS,
      overflowWidgetsDomNode: overflow,
      fixedOverflowWidgets: true,
    });

    this.stopValidation = wireValidation(this.editor);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stopValidation?.();
    this.editor?.dispose();
    this.stopMirror?.();
  }
}

customElements.define("ow-lit-editor", OwLitEditor);
