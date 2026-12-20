const drawnFrames = 60;

const nextFrame = () => new Promise((drawn) => requestAnimationFrame(drawn));

export async function drawnUntil(holds: () => boolean, what: string): Promise<void> {
  for (let frames = 0; !holds(); frames++) {
    if (frames === drawnFrames) throw new Error(`${what} after ${drawnFrames} drawn frames`);
    await nextFrame();
  }
}
