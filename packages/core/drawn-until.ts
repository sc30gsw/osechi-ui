const drawnFrames = 60;

const drawnForMs = 1000;

const nextFrame = () => new Promise((drawn) => requestAnimationFrame(drawn));

export async function drawnUntil(holds: () => boolean, what: string): Promise<void> {
  const started = performance.now();
  for (let frames = 0; !holds(); frames++) {
    if (frames >= drawnFrames && performance.now() - started >= drawnForMs) {
      throw new Error(`${what} after ${drawnFrames} drawn frames and ${drawnForMs} ms`);
    }
    await nextFrame();
  }
}

type Settled<Value> = Value extends PromiseLike<unknown> ? never : Value;

export async function soon<Value>(check: () => Settled<Value>): Promise<Settled<Value>> {
  let last = check;
  const passes = (): boolean => {
    try {
      const value = check();
      last = () => value;
      return true;
    } catch {
      return false;
    }
  };
  await drawnUntil(passes, "the check fails").catch(() => undefined);
  return last();
}
