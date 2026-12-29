import { setTimeout as delay } from "node:timers/promises";

const fetchTimeoutMs = 30_000;
const retryDelayMs = 2_000;

export class FetchFailure extends Error {}

function whyItFailed(error: unknown, timeoutMs: number): string {
  if (error instanceof FetchFailure) return error.message;
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return `no answer within ${timeoutMs} ms`;
  }
  const message = error instanceof Error ? error.message : String(error);
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : "";
  return cause === "" ? message : `${message} (${cause})`;
}

async function tried<Body>(
  url: string,
  read: (response: Response) => Promise<Body>,
  timeoutMs: number,
): Promise<Body> {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new FetchFailure(`answered ${response.status}`);
  return read(response);
}

export async function fetchedTwice<Body>(
  url: string,
  read: (response: Response) => Promise<Body>,
  timeoutMs = fetchTimeoutMs,
  retryAfterMs = retryDelayMs,
): Promise<Body> {
  let first: unknown;
  try {
    return await tried(url, read, timeoutMs);
  } catch (error) {
    first = error;
  }
  await delay(retryAfterMs);
  try {
    return await tried(url, read, timeoutMs);
  } catch (second) {
    const [onFirst, onRetry] = [first, second].map((error) => whyItFailed(error, timeoutMs));
    const said =
      onFirst === onRetry
        ? `${onFirst}, on the first try and on the retry`
        : `${onFirst} on the first try, and ${onRetry} on the retry`;
    throw new Error(`${url}: ${said}.`, { cause: new AggregateError([first, second]) });
  }
}
