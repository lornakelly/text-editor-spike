import { load, YAMLException } from "js-yaml";

/**
 * A MINIMAL stand-in for "our own language service", running in a Web Worker.
 *
 * The real project will run its OW language service here (shared with the VS
 * Code extension). This spike just proves the plumbing: Monaco on the main
 * thread talks to a worker over `postMessage`, and the results (completions +
 * diagnostics) render correctly — including inside a Shadow DOM. It does normal
 * YAML only (syntax check + a couple of completions), no schema.
 */

export interface CompletionItemDTO {
  label: string;
  kind: "value" | "property";
  insertText: string;
  detail?: string;
}

export interface DiagnosticDTO {
  line: number;
  column: number;
  endColumn: number;
  message: string;
  severity: "error" | "warning" | "info";
}

export type Req =
  | { id: number; type: "complete"; prefix: string }
  | { id: number; type: "validate"; text: string };

export type Res =
  | { id: number; type: "complete"; items: CompletionItemDTO[] }
  | { id: number; type: "validate"; diagnostics: DiagnosticDTO[] };

const COMPLETIONS: CompletionItemDTO[] = [
  { label: "true", kind: "value", insertText: "true" },
  { label: "false", kind: "value", insertText: "false" },
  { label: "null", kind: "value", insertText: "null" },
  { label: "name", kind: "property", insertText: "name: ", detail: "(from language worker)" },
  { label: "version", kind: "property", insertText: "version: ", detail: "(from language worker)" },
  { label: "enabled", kind: "property", insertText: "enabled: ", detail: "(from language worker)" },
  { label: "settings", kind: "property", insertText: "settings:\n  ", detail: "(from language worker)" },
  { label: "items", kind: "property", insertText: "items:\n  - ", detail: "(from language worker)" },
  { label: "retries", kind: "property", insertText: "retries: ", detail: "(from language worker)" },
];

function validate(text: string): DiagnosticDTO[] {
  const diagnostics: DiagnosticDTO[] = [];

  // Normal YAML syntax validation (the parser runs here, off the main thread).
  try {
    load(text);
  } catch (err) {
    const ex = err as YAMLException;
    const line = (ex.mark?.line ?? 0) + 1;
    const col = (ex.mark?.column ?? 0) + 1;
    diagnostics.push({
      line,
      column: col,
      endColumn: col + 1,
      message: ex.reason ?? ex.message,
      severity: "error",
    });
  }

  // One tiny custom rule: flag TODO/FIXME markers in comments.
  text.split("\n").forEach((lineText, i) => {
    const m = lineText.match(/#.*\b(TODO|FIXME)\b/);
    if (m) {
      const col = lineText.indexOf(m[1]) + 1;
      diagnostics.push({
        line: i + 1,
        column: col,
        endColumn: col + m[1].length,
        message: `${m[1]} found`,
        severity: "info",
      });
    }
  });

  return diagnostics;
}

// Use global add/postMessage so we don't need worker-specific lib types.
const post = (msg: Res) => (postMessage as (m: Res) => void)(msg);

addEventListener("message", (e: MessageEvent<Req>) => {
  const req = e.data;
  switch (req.type) {
    case "complete": {
      const items = COMPLETIONS.filter((c) => c.label.startsWith(req.prefix));
      post({ id: req.id, type: "complete", items });
      break;
    }
    case "validate": {
      post({ id: req.id, type: "validate", diagnostics: validate(req.text) });
      break;
    }
  }
});
