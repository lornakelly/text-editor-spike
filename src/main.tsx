import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

// No <StrictMode>: it double-invokes effects in dev, which would tear down and
// rebuild the Monaco instance on mount — noisy for an imperative editor demo.
createRoot(document.getElementById("root")!).render(<App />);
