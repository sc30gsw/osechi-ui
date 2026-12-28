import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const pagination = (props: PropsOf<"Pagination"> = {}) =>
  fixture("Pagination", { total: 10, "aria-label": "Results", ...props });

const composed = (props: PropsOf<"Pagination.Control"> = {}) =>
  fixture("Pagination.Root", { total: 10 }, [fixture("Pagination.Control", props, "1")]);

const activePage = fixture("Pagination.Root", { total: 10, defaultValue: 1 }, [
  fixture("Pagination.Control", { active: true }, "1"),
]);

const page = { at: { of: "Pagination.Control", part: "root" } } as const;
const written = {
  light: "oklch(0.274 0.006 286.03)",
  dark: "oklch(0.871 0.006 286.29)",
};
const dots = { at: { of: "Pagination.Dots", part: "root" } } as const;
const hover = { light: "oklch(0.9108 0.0012 286.28)", dark: "oklch(0.3027 0.0058 286.03)" };

export const paginationLook: LookSpec = [
  looks(composed(), "background-color", "transparent", undefined, page),
  looks(composed(), "border-top-width", "0px", undefined, page),
  looks(composed(), "height", "2rem", undefined, page),
  looks(composed(), "font-size", "0.875rem", undefined, page),
  looks(composed(), "font-weight", "500", undefined, page),
  looks(composed(), "border-top-left-radius", "1.5rem", undefined, page),
  looks(composed(), "transition-property", "transform, background-color", undefined, page),
  looks(composed(), "transition-duration", "250ms, 100ms", undefined, page),
  looks(composed(), "transition-timing-function", `ease, ${motion.out}`, undefined, page),
  looks(composed(), "transition-property", "none", undefined, {
    ...page,
    media: { reducedMotion: true },
  }),
  looks(composed({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, page),
  looks(composed({ disabled: true }), "pointer-events", "auto", undefined, page),
  looks(composed({ disabled: true }), "cursor", "not-allowed", undefined, page),
  looks(composed({ disabled: true }), "transform", "none", undefined, {
    ...page,
    state: "pressed",
  }),
  looks(composed({ disabled: true }), "background-color", "transparent", undefined, {
    ...page,
    state: "hover",
  }),
  looks(composed(), "transform", statuses.pressedScale, undefined, { ...page, state: "pressed" }),
  looks(pagination(), "column-gap", "4px", undefined, { at: { of: "Group", part: "root" } }),
  ...schemes.flatMap((scheme) => [
    looks(composed(), "color", visualReference[scheme].foreground, undefined, { ...page, scheme }),
    looks(composed(), "background-color", hover[scheme], undefined, {
      ...page,
      scheme,
      state: "hover",
    }),
    looks(activePage, "background-color", visualReference[scheme].neutral, undefined, {
      ...page,
      scheme,
    }),
    looks(activePage, "color", visualReference[scheme].foreground, undefined, {
      ...page,
      scheme,
    }),
    looks(activePage, "background-color", hover[scheme], undefined, {
      ...page,
      scheme,
      state: "pressed",
    }),
    looks(pagination(), "color", visualReference[scheme].muted, undefined, { ...dots, scheme }),
    looks(pagination({ dotsIcon: "…" }), "color", written[scheme], undefined, { ...dots, scheme }),
    looks(composed(), "outline-width", statuses.focusRingWidth, undefined, {
      ...page,
      scheme,
      state: "focus-visible",
    }),
    looks(composed(), "outline-offset", statuses.focusRingOffset, undefined, {
      ...page,
      scheme,
      state: "focus-visible",
    }),
    looks(composed(), "outline-color", visualReference[scheme].accent, undefined, {
      ...page,
      scheme,
      state: "focus-visible",
    }),
  ]),
];
