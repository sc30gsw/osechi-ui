export const lateReadWait = 2_000;

export async function lateRead<T>(
  inFlight: Promise<T> | undefined,
  wait: number,
): Promise<T | undefined> {
  if (inFlight === undefined) return undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<undefined>((resolve) => {
    timer = setTimeout(resolve, wait, undefined);
  });
  try {
    return await Promise.race([inFlight.catch(() => undefined), expired]);
  } finally {
    clearTimeout(timer);
  }
}

export function pollEndedAtItsCut(cause: unknown): boolean {
  const text = cause instanceof Error ? cause.message : String(cause);
  return text.includes("expect.poll") && text.includes("timed out after");
}

export async function snapshotAfterThePoll<T>({
  last,
  inFlight,
  cause,
  wait,
}: {
  last: T | undefined;
  inFlight: Promise<T> | undefined;
  cause: unknown;
  wait: number;
}): Promise<T | undefined> {
  if (last !== undefined) return last;
  if (!pollEndedAtItsCut(cause)) return undefined;
  return lateRead(inFlight, wait);
}
