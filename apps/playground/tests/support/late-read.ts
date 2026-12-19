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
