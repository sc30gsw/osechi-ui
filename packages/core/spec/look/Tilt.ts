import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const tilt = (props: PropsOf<"Tilt"> = {}) =>
  fixture("Tilt", props, [fixture("Tilt.Layer", {}, "Tea")]);

const content = { at: { part: "content" } } as const;

export const tiltLook: LookSpec = [
  looks(tilt(), "transition-property", "transform", undefined, content),
  looks(tilt(), "transition-duration", "0.3s", undefined, content),
  looks(tilt({ transitionDuration: 100 }), "transition-duration", "0.2s", undefined, content),
  looks(tilt({ resetTransitionDuration: 50 }), "transition-duration", "0.05s", undefined, content),
];
