import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";

/**
 * Monaco needs its base editor worker (`editorWorkerService`) for internal
 * services. We deliberately do NOT use monaco-yaml's language worker — the real
 * project drives completion/validation from its OWN language service, which in
 * this spike is a separate Web Worker (`languageWorker.ts` via `languageClient`).
 */
let configured = false;
export function setupMonacoWorkers(): void {
  if (configured) return;
  configured = true;
  (self as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
    getWorker() {
      return new EditorWorker();
    },
  };
}
