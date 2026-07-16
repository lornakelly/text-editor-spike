import * as monaco from "monaco-editor";
import { languageClient } from "./languageClient";

const OWNER = "yaml-check";

const SEVERITY: Record<string, monaco.MarkerSeverity> = {
  error: monaco.MarkerSeverity.Error,
  warning: monaco.MarkerSeverity.Warning,
  info: monaco.MarkerSeverity.Info,
};

/**
 * Validate the model via the language worker and push the results as Monaco
 * markers (main thread → `setModelMarkers`). Markers (squiggles + gutter)
 * render inside the shadow root. Normal YAML only — no schema.
 */
export async function validateModel(
  model: monaco.editor.ITextModel,
): Promise<void> {
  const diagnostics = await languageClient.validate(model.getValue());
  if (model.isDisposed()) return;
  monaco.editor.setModelMarkers(
    model,
    OWNER,
    diagnostics.map((d) => ({
      severity: SEVERITY[d.severity] ?? monaco.MarkerSeverity.Info,
      message: d.message,
      startLineNumber: d.line,
      startColumn: d.column,
      endLineNumber: d.line,
      endColumn: d.endColumn,
    })),
  );
}

/**
 * Wire live validation onto an editor: validate once now, then re-validate
 * (debounced) on every edit. Returns a disposer that cancels any pending run
 * and stops listening. Shared by both hosts.
 */
export function wireValidation(
  editor: monaco.editor.IStandaloneCodeEditor,
): () => void {
  const model = editor.getModel();
  if (!model) return () => {};
  void validateModel(model);
  let timer: ReturnType<typeof setTimeout>;
  const sub = editor.onDidChangeModelContent(() => {
    clearTimeout(timer);
    timer = setTimeout(() => void validateModel(model), 150);
  });
  return () => {
    clearTimeout(timer);
    sub.dispose();
  };
}
