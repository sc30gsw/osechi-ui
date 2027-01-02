import type { FloatingWindowSize } from "#/src/floating-window-size.ts";

export type FloatingWindowResize = { readonly from: FloatingWindowSize } | "resting";

export type FloatingWindowResizeSignal =
  | { readonly name: "press"; readonly size: FloatingWindowSize }
  | { readonly name: "move"; readonly by: readonly [x: number, y: number] }
  | { readonly name: "stop" };

type FloatingWindowResizeStep = {
  readonly resize: FloatingWindowResize;
  readonly starts?: true;
  readonly asked?: FloatingWindowSize;
  readonly ends?: true;
};

export function afterResizeSignal(
  resize: FloatingWindowResize,
  signal: FloatingWindowResizeSignal,
  isResizable: boolean,
): FloatingWindowResizeStep {
  if (signal.name === "press") {
    return isResizable ? { resize: { from: signal.size }, starts: true } : { resize };
  }
  if (resize === "resting") return { resize };
  if (signal.name === "stop") return { resize: "resting", ends: true };
  const [x, y] = signal.by;
  return {
    resize,
    asked: { width: resize.from.width + x, height: resize.from.height + y },
  };
}
