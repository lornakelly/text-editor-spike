import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `worker.format: "es"` is required for Monaco's editor/yaml web workers,
// which we import via Vite's `?worker` suffix (see src/monacoWorkers.ts).
export default defineConfig({
  plugins: [react()],
  worker: { format: "es" },
});
