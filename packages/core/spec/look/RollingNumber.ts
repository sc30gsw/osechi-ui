import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";

const number = fixture("RollingNumber", { value: 12.5, fz: 40 });

const digit = { at: { part: "digit" } } as const;
const copyValue = { at: { part: "copyValue" } } as const;

export const rollingNumberLook: LookSpec = [
  looks(number, "line-height", "40px"),
  looks(number, "height", "40px", undefined, digit),
  looks(number, "overflow", "hidden", undefined, digit),
  looks(number, "transition-property", "width, opacity", undefined, digit),
  looks(number, "transition-property", "none", undefined, {
    ...digit,
    media: { reducedMotion: true },
  }),
  looks(number, "color", "transparent", undefined, copyValue),
];
