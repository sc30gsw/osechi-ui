import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookEntry, LookSpec, PropsOf } from "#/spec/format.ts";
import { mix, motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const toggle = (props: PropsOf<"Toggle"> = {}) => fixture("Toggle", props, "Bold");
const active = (props: PropsOf<"Toggle"> = {}) => toggle({ active: true, ...props });

const colourEntries = schemes.flatMap((scheme): LookEntry[] => {
  const tokens = visualReference[scheme];
  const neutralHover = mix(tokens.neutral, 96, tokens.neutralForeground, 4);
  const soft = mix(tokens.accent, tokens.soft, "transparent");
  const softHover = mix(tokens.accent, tokens.softHover, "transparent");
  const softText = mix(
    tokens.accent,
    tokens.softForeground[0],
    tokens.foreground,
    tokens.softForeground[1],
  );
  const hovered = { scheme, state: "hover" } as const;
  const pressed = { scheme, state: "pressed" } as const;
  const focused = { scheme, state: "focus-visible" } as const;
  return [
    looks(toggle(), "background-color", tokens.neutral, undefined, { scheme }),
    looks(toggle(), "color", tokens.foreground, undefined, { scheme }),
    looks(toggle(), "background-color", neutralHover, undefined, hovered),
    looks(toggle(), "background-color", neutralHover, undefined, pressed),
    looks(active(), "background-color", soft, undefined, { scheme }),
    looks(active(), "color", softText, undefined, { scheme }),
    looks(active(), "background-color", softHover, undefined, hovered),
    looks(active(), "background-color", softHover, undefined, pressed),
    looks(active({ variant: "filled" }), "background-color", tokens.accent, undefined, { scheme }),
    looks(active({ variant: "filled" }), "color", tokens.accentForeground, undefined, { scheme }),
    looks(
      active({ variant: "filled" }),
      "background-color",
      mix(tokens.accent, 90, tokens.accentForeground, 10),
      undefined,
      hovered,
    ),
    looks(toggle({ disabled: true }), "background-color", tokens.neutral, undefined, { scheme }),
    looks(active({ disabled: true }), "background-color", soft, undefined, { scheme }),
    looks(toggle({ disabled: true }), "background-color", tokens.neutral, undefined, hovered),
    looks(active({ disabled: true }), "background-color", soft, undefined, hovered),
    looks(toggle({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { scheme }),
    looks(toggle(), "outline-style", "solid", undefined, focused),
    looks(toggle(), "outline-width", statuses.focusRingWidth, undefined, focused),
    looks(toggle(), "outline-offset", statuses.focusRingOffset, undefined, focused),
    looks(toggle(), "outline-color", tokens.accent, undefined, focused),
  ];
});

const narrow = { media: { width: "narrow" } } as const;
const md = { media: { width: "md" } } as const;

const heights = [
  [undefined, "2.5rem", "2.25rem"],
  ["xs", "2.25rem", "2rem"],
  ["sm", "2.5rem", "2.25rem"],
  ["md", "2.75rem", "2.5rem"],
] as const;

const sizeEntries = heights.flatMap(([size, onAPhone, fromMd]) => {
  const given = size === undefined ? {} : { size };
  return (["width", "height"] as const).flatMap((property) => [
    looks(toggle(given), property, onAPhone, undefined, narrow),
    looks(toggle(given), property, fromMd, undefined, md),
  ]);
});

const lengthEntries = [
  looks(toggle(), "padding-inline-start", "0px"),
  looks(toggle({ autoWidth: true, size: "xs" }), "padding-inline-start", "0.75rem"),
  looks(toggle({ autoWidth: true }), "padding-inline-start", "1rem"),
  looks(toggle({ autoWidth: true, size: "md" }), "padding-inline-start", "1rem"),
  looks(toggle({ autoWidth: true, size: "lg" }), "padding-inline-start", "1.25rem"),
  looks(toggle({ autoWidth: true, size: "xl" }), "padding-inline-start", "1.5rem"),
  looks(toggle(), "font-size", "0.875rem"),
  looks(toggle({ size: "xs" }), "font-size", "0.875rem"),
  looks(toggle({ size: "md" }), "font-size", "1rem"),
  looks(toggle({ size: "lg" }), "font-size", "1.125rem"),
  looks(toggle({ size: "xl" }), "font-size", "1.25rem"),
  looks(toggle(), "font-weight", "500"),
  looks(toggle(), "border-top-width", "0px"),
  looks(toggle(), "border-top-left-radius", "1.5rem"),
  looks(toggle({ radius: "lg" }), "border-top-left-radius", "0.5rem"),
  looks(toggle(), "cursor", "pointer"),
  looks(toggle({ disabled: true }), "cursor", "not-allowed"),
  looks(
    unbuilt("Toggle", { component: "a", href: "#toggle" }, "Bold"),
    "text-decoration-line",
    "none",
  ),
];

const motionEntries = [
  looks(toggle(), "transform", statuses.pressedScale, undefined, { state: "pressed" }),
  looks(toggle({ size: "xs" }), "transform", "scale(0.98)", undefined, { state: "pressed" }),
  looks(toggle({ size: "md" }), "transform", "scale(0.96)", undefined, { state: "pressed" }),
  looks(toggle(), "transition-property", "transform, background-color, box-shadow"),
  looks(toggle(), "transition-duration", `${motion.press}, ${motion.colour}, ${motion.colour}`),
  looks(toggle(), "transition-timing-function", `${motion.smooth}, ${motion.out}, ${motion.out}`),
  looks(toggle(), "transition-property", "none", undefined, { media: { reducedMotion: true } }),
];

export const toggleLook: LookSpec = [
  ...colourEntries,
  ...sizeEntries,
  ...lengthEntries,
  ...motionEntries,
];
