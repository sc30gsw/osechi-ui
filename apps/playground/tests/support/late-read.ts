import { expect } from "e2e";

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

function pollEndedAtItsCut(cause: unknown): boolean {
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

export async function expectReadToEqual<T>(read: () => Promise<T>, expected: T): Promise<void> {
  let last: { value: T } | undefined;
  let inFlight: Promise<{ value: T }> | undefined;
  try {
    await expect
      .poll(
        async () => {
          inFlight = read().then((value) => ({ value }));
          last = await inFlight;
          return last.value;
        },
        { timeout: 1_000, intervals: [50] },
      )
      .toEqual(expected);
  } catch (cause) {
    const late =
      last === undefined
        ? await snapshotAfterThePoll({ last, inFlight, cause, wait: lateReadWait })
        : undefined;
    if (late === undefined) throw cause;
    expect(late.value).toEqual(expected);
  }
}
