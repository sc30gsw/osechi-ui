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

function pollCutBeforeItJudgedARead(cause: unknown): boolean {
  const text = cause instanceof Error ? cause.message : String(cause);
  return (
    text.includes("expect.poll") &&
    text.includes("timed out after") &&
    text.includes("last: no read completed")
  );
}

export async function snapshotAfterThePoll<T>({
  inFlight,
  cause,
  wait,
}: {
  inFlight: Promise<T> | undefined;
  cause: unknown;
  wait: number;
}): Promise<T | undefined> {
  if (!pollCutBeforeItJudgedARead(cause)) return undefined;
  return lateRead(inFlight, wait);
}

export async function expectReadToEqual<T>(read: () => Promise<T>, expected: T): Promise<void> {
  let inFlight: Promise<{ value: T }> | undefined;
  try {
    await expect
      .poll(
        async () => {
          inFlight = read().then((value) => ({ value }));
          return (await inFlight).value;
        },
        { timeout: 1_000, intervals: [50] },
      )
      .toEqual(expected);
  } catch (cause) {
    const late = await snapshotAfterThePoll({ inFlight, cause, wait: lateReadWait });
    if (late === undefined) throw cause;
    expect(late.value).toEqual(expected);
  }
}
