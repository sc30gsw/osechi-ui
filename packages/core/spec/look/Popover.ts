import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { fieldOnASurface, schemes, visualReference } from "#/spec/look/reference.ts";

const popover = (
  props: Partial<PropsOf<"Popover">> = {},
  content: Parameters<typeof fixture<"PopoverDropdown">>[2] = "Content",
) =>
  fixture("Popover", { opened: true, withArrow: true, withinPortal: false, ...props }, [
    fixture("PopoverTarget", {}, [fixture("Button", {}, "Open")]),
    fixture("PopoverDropdown", {}, content),
  ]);

const aroundAField = popover({}, [fixture("Input")]);

const dropdown = { at: { part: "dropdown" } } as const;
const arrow = { at: { part: "arrow" } } as const;
const inTheDark = { scheme: "dark" } as const;

export const popoverLook: LookSpec = [
  looks(popover(), "background-color", "rgb(255, 255, 255)", undefined, dropdown),
  looks(popover(), "background-color", "oklch(21.03% 0.0059 285.89)", undefined, {
    ...dropdown,
    ...inTheDark,
  }),
  looks(popover(), "color", "oklch(21.03% 0.0059 285.89)", undefined, dropdown),
  looks(popover(), "color", "oklch(99.11% 0 0)", undefined, { ...dropdown, ...inTheDark }),
  ...schemes.map((scheme) =>
    looks(popover(), "box-shadow", visualReference[scheme].overlayShadow, undefined, {
      ...dropdown,
      scheme,
    }),
  ),
  looks(popover(), "border-top-width", "0px", undefined, dropdown),
  looks(popover(), "border-top-left-radius", "1.5rem", undefined, dropdown),
  looks(popover(), "padding-top", "16px", undefined, dropdown),
  looks(popover(), "padding-inline-start", "16px", undefined, dropdown),
  looks(popover(), "transition-duration", "150ms", undefined, dropdown),
  looks(popover(), "background-color", "rgb(255, 255, 255)", undefined, arrow),
  looks(popover(), "border-top-width", "0px", undefined, arrow),
  looks(popover(), "transition-duration", "0s", undefined, {
    ...dropdown,
    media: { reducedMotion: true },
  }),
  looks(popover({ withOverlay: true }), "background-color", "rgba(0, 0, 0, 0.6)", undefined, {
    at: { part: "overlay" },
  }),
  ...schemes.flatMap((scheme) => {
    const field = { at: { of: "Input", part: "input" }, scheme } as const;
    return [
      looks(aroundAField, "background-color", fieldOnASurface(scheme).background, undefined, field),
      looks(aroundAField, "box-shadow", fieldOnASurface(scheme).line, undefined, field),
    ];
  }),
];
