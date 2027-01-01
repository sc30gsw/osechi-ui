import type { OtherOutline } from "#/tests/support/other-outline.ts";

export const deviceFrameOutlines: readonly OtherOutline[] = [
  {
    file: "packages/animated/src/DeviceFrame.tsx",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason: "what is in the screen would cover a ring on it",
  },
  {
    file: "packages/animated/src/DeviceFrame.tsx",
    property: "outlineStyle",
    value: '{default:"none",":has(>:focus-visible)":"solid"}',
    alone: false,
    reason: "the frame draws the ring while its screen holds the keyboard's focus",
  },
];
