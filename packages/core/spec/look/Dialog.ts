import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const dialog = fixture(
  "Dialog",
  { opened: true, withinPortal: false, transitionProps: { duration: 0 } },
  "Content",
);

export const dialogLook: LookSpec = [
  looks(dialog, "border-top-left-radius", "1.5rem"),
  looks(dialog, "padding-top", "1rem"),
  ...schemes.flatMap((scheme) => {
    const { overlay, overlayShadow, border, foreground } = visualReference[scheme];
    return [
      looks(dialog, "background-color", overlay, undefined, { scheme }),
      looks(dialog, "box-shadow", overlayShadow, undefined, { scheme }),
      looks(dialog, "border-top-color", border, undefined, { scheme }),
      looks(dialog, "color", foreground, undefined, { scheme }),
    ];
  }),
];
