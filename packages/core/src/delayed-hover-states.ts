export type HoverRequest = "open" | "close";

type Asked = { readonly runs: HoverRequest | undefined; readonly waits: HoverRequest | undefined };

export function askedAfter(request: HoverRequest, delay: number | undefined): Asked {
  return delay === undefined || delay === 0
    ? { runs: request, waits: undefined }
    : { runs: undefined, waits: request };
}
