import { useEffect, useRef } from "react";
import "./LitMonacoEditor"; // registers the <ow-lit-editor> custom element

/** Instantiates the LitElement web component (which hosts Monaco in Lit's shadow root). */
export function LitHost() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const el = document.createElement("ow-lit-editor");
    host.appendChild(el);
    return () => el.remove();
  }, []);

  return <div className="pane-host" ref={ref} />;
}
