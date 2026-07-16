import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor";
import { setupMonacoWorkers } from "./monacoWorkers";
import { configureLanguage } from "./language";
import { wireValidation } from "./validate";
import { createShadowEditor } from "./monacoShadow";

setupMonacoWorkers();
configureLanguage();

/** A Monaco editor mounted inside its own Shadow DOM (fix always applied). */
export function MonacoEditor() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const handle = createShadowEditor(host);

    if (import.meta.env.DEV) {
      const w = window as unknown as Record<string, unknown>;
      w.__ed = handle.editor;
      w.__monaco = monaco;
    }

    const stopValidation = wireValidation(handle.editor);

    return () => {
      stopValidation();
      handle.dispose();
    };
  }, []);

  return <div className="pane-host" ref={hostRef} />;
}
