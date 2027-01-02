import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const floating = (props: PropsOf<"FloatingWindow"> = {}) =>
  fixture("FloatingWindow", { withinPortal: false, ...props }, [
    fixture("FloatingWindowResizeHandle"),
  ]);

const dimensions = { initialWidth: 200, initialHeight: 150 };
const handle = { at: { of: "FloatingWindowResizeHandle", part: "root" } } as const;
const grip = { ...handle, pseudo: "::after" } as const;

export const floatingWindowLook: LookSpec = [
  looks(floating(), "border-top-left-radius", "1.5rem"),
  looks(floating(), "cursor", "grab"),
  looks(floating(), "width", "32px", undefined, { pseudo: "::before" }),
  looks(floating({ dimensions }), "width", "200px"),
  looks(floating({ dimensions }), "height", "150px"),
  looks(floating({ dimensions }), "cursor", "nwse-resize", undefined, handle),
  looks(floating({ dimensions: { minWidth: 200 } }), "cursor", "ew-resize", undefined, handle),
  looks(floating({ dimensions: { minHeight: 90 } }), "cursor", "ns-resize", undefined, handle),
  looks(floating({ dimensions }), "width", "24px", undefined, handle),
  looks(floating({ dimensions }), "width", "8px", undefined, grip),
  looks(floating({ dimensions }), "width", "12px", undefined, { ...grip, state: "pressed" }),
  looks(floating({ dimensions }), "outline-offset", "-2px", undefined, {
    ...handle,
    state: "focus-visible",
  }),
  ...schemes.flatMap((scheme) => [
    looks(floating(), "background-color", visualReference[scheme].overlay, undefined, { scheme }),
    looks(floating(), "color", visualReference[scheme].foreground, undefined, { scheme }),
    looks(floating(), "box-shadow", visualReference[scheme].overlayShadow, undefined, { scheme }),
    looks(floating({ dimensions }), "color", visualReference[scheme].foreground, undefined, {
      ...handle,
      scheme,
    }),
    looks(
      floating({ dimensions }),
      "border-bottom-color",
      visualReference[scheme].muted,
      undefined,
      {
        ...grip,
        scheme,
      },
    ),
    looks(
      floating({ dimensions }),
      "border-bottom-color",
      visualReference[scheme].foreground,
      undefined,
      {
        ...grip,
        scheme,
        state: "hover",
      },
    ),
    looks(
      floating({ dimensions }),
      "border-bottom-color",
      visualReference[scheme].foreground,
      undefined,
      {
        ...grip,
        scheme,
        state: "pressed",
      },
    ),
    looks(floating({ dimensions }), "outline-color", visualReference[scheme].accent, undefined, {
      ...handle,
      scheme,
      state: "focus-visible",
    }),
  ]),
];
