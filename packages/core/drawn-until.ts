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
