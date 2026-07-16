import { useState } from "react";
import { MonacoEditor } from "./MonacoEditor";
import { LitHost } from "./LitHost";

type Host = "react" | "lit";

export function App() {
  const [host, setHost] = useState<Host>("react");

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Monaco × Shadow DOM</h1>
          <p className="subtitle">
            Proving Monaco embeds in a Shadow DOM,
            with regular YAML intellisense driven by a Web Worker — in both a
            React host and a LitElement host (QF's shape).
          </p>
        </div>
        <div>
          <div className="segmented" role="group" aria-label="Host framework">
            <button
              className={host === "react" ? "active" : ""}
              onClick={() => setHost("react")}
            >
              React host
            </button>
            <button
              className={host === "lit" ? "active" : ""}
              onClick={() => setHost("lit")}
            >
              LitElement host (QF shape)
            </button>
          </div>
          <p className="subtitle">
            Switches which framework hosts the same shadow-DOM editor — proving
            the fix works in a plain React shadow root and in Lit's own (QF's shape).
          </p>
        </div>
      </header>

      <main className="editor-wrap">
        <div className="pane">
          {host === "react" ? (
            <MonacoEditor key="react" />
          ) : (
            <LitHost key="lit" />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <span className="badge ok">
          {host === "lit" ? "Lit" : "React"} host · Shadow DOM
        </span>
        <span>
          Try: <kbd>Ctrl/Cmd</kbd>+<kbd>Space</kbd> for completions (from the
          worker) · type invalid YAML (e.g. <code>x: [1</code>) for a syntax
          error · the <code># TODO</code> line shows a custom marker. All widgets
          render <em>inside</em> the shadow root.
        </span>
      </footer>
    </div>
  );
}
