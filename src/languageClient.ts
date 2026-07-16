import LanguageWorker from "./languageWorker?worker";
import type {
  Req,
  Res,
  CompletionItemDTO,
  DiagnosticDTO,
} from "./languageWorker";

/**
 * Main-thread client for the language worker. Sends id-tagged requests and
 * resolves the matching response — the pattern the real Monaco↔language-service
 * binding will use (whether the service is a plain worker or an LSP over a
 * worker). `./languageWorker?worker` bundles the worker; the `import type` is
 * erased, so no worker code leaks onto the main thread.
 */
const worker = new LanguageWorker();
const pending = new Map<number, (res: Res) => void>();
let nextId = 1;

worker.addEventListener("message", (e: MessageEvent<Res>) => {
  const res = e.data;
  const resolve = pending.get(res.id);
  if (resolve) {
    pending.delete(res.id);
    resolve(res);
  }
});

// Distributive omit so each union member keeps its own fields (prefix / text).
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

function request<T extends Res>(req: DistributiveOmit<Req, "id">): Promise<T> {
  return new Promise<T>((resolve) => {
    const id = nextId++;
    pending.set(id, resolve as (res: Res) => void);
    worker.postMessage({ ...req, id } as Req);
  });
}

export const languageClient = {
  complete: (prefix: string): Promise<CompletionItemDTO[]> =>
    request<Extract<Res, { type: "complete" }>>({
      type: "complete",
      prefix,
    }).then((r) => r.items),

  validate: (text: string): Promise<DiagnosticDTO[]> =>
    request<Extract<Res, { type: "validate" }>>({
      type: "validate",
      text,
    }).then((r) => r.diagnostics),
};
