import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

const resizeSettles = 350;

export type Scroll = {
  readonly to: (y: number) => Promise<void>;
  readonly moveSilently: (y: number) => void;
  readonly resize: () => Promise<void>;
  readonly settled: () => Promise<void>;
};

export function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function nextFrame(): Promise<number> {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

export async function lateWindowEventsPass(): Promise<void> {
  await nextFrame();
  await nextFrame();
}

export async function atScroll(
  { flush, replaced }: Pick<PrimitiveBrowserEnv, "flush" | "replaced">,
  start: number,
  run: (scroll: Scroll) => Promise<void> | void,
): Promise<void> {
  await lateWindowEventsPass();
  const restore = replaced(window, "scrollY", start);
  const moveSilently = (y: number) => {
    replaced(window, "scrollY", y);
  };
  const send = async (type: "resize" | "scroll") => {
    window.dispatchEvent(new Event(type));
    await nextTask();
    flush();
  };
  try {
    await run({
      to: async (y) => {
        moveSilently(y);
        await send("scroll");
      },
      moveSilently,
      resize: () => send("resize"),
      settled: async () => {
        await new Promise((resolve) => setTimeout(resolve, resizeSettles));
        flush();
      },
    });
  } finally {
    restore();
  }
}
