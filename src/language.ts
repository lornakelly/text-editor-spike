import * as monaco from "monaco-editor";
import { languageClient } from "./languageClient";

const KIND: Record<string, monaco.languages.CompletionItemKind> = {
  value: monaco.languages.CompletionItemKind.Value,
  property: monaco.languages.CompletionItemKind.Property,
};

/**
 * Editor theme + an ASYNC completion provider that fetches suggestions from the
 * language worker (`languageClient`). This is the shape the real Monaco↔language
 * service binding takes: providers on the main thread delegating to the worker.
 */
let configured = false;
export function configureLanguage(): void {
  if (configured) return;
  configured = true;

  monaco.editor.defineTheme("ow-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#1c222c",
      "editor.foreground": "#e6edf3",
    },
  });

  monaco.languages.registerCompletionItemProvider("yaml", {
    async provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      const range: monaco.IRange = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const items = await languageClient.complete(word.word);
      return {
        suggestions: items.map((i) => ({
          label: i.label,
          kind: KIND[i.kind] ?? monaco.languages.CompletionItemKind.Text,
          insertText: i.insertText,
          detail: i.detail,
          range,
        })),
      };
    },
  });
}
