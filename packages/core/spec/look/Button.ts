import { button, group, looks, testColours, unbuiltButton } from "#/spec/fixtures.ts";
import type { LookEntry, LookSpec } from "#/spec/format.ts";
import { buttonFamilyLook } from "#/spec/look/button-family.ts";

const narrow = { media: { width: "narrow" } } as const;
const md = { media: { width: "md" } } as const;
const wide = { media: { width: "wide" } } as const;

const sizeEntries = [
  looks(button(), "height", "2.5rem", undefined, narrow),
  looks(button({ size: "xs" }), "height", "2.25rem", undefined, narrow),
  looks(button({ size: "sm" }), "height", "2.5rem", undefined, narrow),
  looks(button({ size: "md" }), "height", "2.75rem", undefined, narrow),
  looks(button({ size: "lg" }), "height", "3rem", undefined, narrow),
  looks(button(), "height", "2.25rem", undefined, wide),
  looks(button(), "height", "2.25rem", undefined, md),
  looks(button({ size: "xs" }), "height", "2rem", undefined, wide),
  looks(button({ size: "sm" }), "height", "2.25rem", undefined, wide),
  looks(button({ size: "md" }), "height", "2.5rem", undefined, wide),
  looks(button({ size: "3rem" }), "height", "3rem", undefined, narrow),
  looks(unbuiltButton({ size: "compact-xs" }), "height", "1.75rem", undefined, narrow),
  looks(unbuiltButton({ size: "compact-sm" }), "height", "2rem", undefined, narrow),
  looks(unbuiltButton({ size: "compact-md" }), "height", "2.25rem", undefined, narrow),
  looks(unbuiltButton({ size: "compact-lg" }), "height", "2.5rem", undefined, narrow),
  looks(unbuiltButton({ size: "compact-xl" }), "height", "3rem", undefined, narrow),
  looks(button({ size: "xs" }), "padding-inline-start", "0.75rem", undefined, narrow),
  looks(button({ size: "sm" }), "padding-inline-start", "1rem", undefined, narrow),
  looks(button({ size: "md" }), "padding-inline-start", "1rem", undefined, narrow),
  looks(button({ size: "lg" }), "padding-inline-start", "1.25rem", undefined, narrow),
  looks(button({ size: "xs" }), "font-size", "0.875rem", undefined, narrow),
  looks(button({ size: "sm" }), "font-size", "0.875rem", undefined, narrow),
  looks(button({ size: "md" }), "font-size", "1rem", undefined, narrow),
  looks(button({ size: "lg" }), "font-size", "1.125rem", undefined, narrow),
  looks(button({ size: "xs" }), "transform", "scale(0.98)", undefined, { state: "pressed" }),
  looks(button({ size: "md" }), "transform", "scale(0.96)", undefined, { state: "pressed" }),
  looks(button(), "border-top-left-radius", "1.5rem"),
  looks(button({ radius: "lg" }), "border-top-left-radius", "0.5rem"),
  looks(button(), "font-weight", "500"),
];

const { salmon } = testColours;
const givenColour = "oklch(0.45 0.15 260)";
const inner = { part: "inner" } as const;

const partEntries: LookEntry[] = [
  looks(button({ variant: "outline", color: givenColour }), "border-top-color", givenColour),
  looks(button({ style: { "--button-bg": salmon } }), "background-color", salmon),
  looks(unbuiltButton({ component: "a", href: "#button" }), "text-decoration-line", "none"),
  {
    fixture: button(),
    at: inner,
    property: "justify-content",
    value: "center",
    status: "holds",
  },
  {
    fixture: unbuiltButton({ justify: "space-between" }),
    at: inner,
    property: "justify-content",
    value: "space-between",
    status: "holds",
  },
  {
    fixture: group(),
    at: { of: "Button", part: "root" },
    property: "border-end-end-radius",
    value: "0px",
    status: "holds",
  },
];

export const buttonLook: LookSpec = [
  ...buttonFamilyLook(unbuiltButton),
  ...sizeEntries,
  ...partEntries,
];
