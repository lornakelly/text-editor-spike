// A plain YAML document for the demo. Exercise the editor:
//  - Ctrl/Cmd+Space → completions served by the language worker
//    (name, version, enabled, true, false, null).
//  - The `# TODO` line shows a custom marker from the worker.
//  - Type invalid YAML (e.g. `x: [1`) to see a syntax-error squiggle.
export const SAMPLE = `# Regular YAML — Monaco running inside a Shadow DOM
name: example
version: 1.0.0
settings:
  enabled: true
  retries: 3
items:
  - first
  - second
`;
