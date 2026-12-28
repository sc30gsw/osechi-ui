export type TiltReading = {
  readonly source: "mouse" | "deviceOrientation";
  readonly roll: number;
  readonly tilt: number;
};

export type TiltSignal =
  | {
      readonly type: "oriented";
      readonly beta: number | null;
      readonly gamma: number | null;
    }
  | {
      readonly type: "moved";
      readonly x: number;
      readonly y: number;
      readonly box: Pick<DOMRect, "left" | "top" | "width" | "height">;
    }
  | { readonly type: "left" };

export const level: TiltReading = Object.freeze({ source: "mouse", roll: 0, tilt: 0 });

export function tiltAfter(held: TiltReading, signal: TiltSignal): TiltReading {
  if (signal.type === "oriented") {
    if (held.source === "mouse" && !signal.beta && !signal.gamma) return held;
    return {
      source: "deviceOrientation",
      roll: 0 - (signal.beta ?? 0) / 90,
      tilt: (signal.gamma ?? 0) / 90,
    };
  }
  if (held.source === "deviceOrientation") return held;
  if (signal.type === "left") return level;
  if (signal.box.width === 0 || signal.box.height === 0) return held;
  return {
    source: "mouse",
    roll: 0 - (signal.y - signal.box.top - signal.box.height / 2) / signal.box.height,
    tilt: (signal.x - signal.box.left - signal.box.width / 2) / signal.box.width,
  };
}
