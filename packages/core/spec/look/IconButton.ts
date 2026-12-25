import { iconButton, iconButtonIcon, looks, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { LookEntry, LookSpec, Props } from "#/spec/format.ts";
import { buttonFamilyLook } from "#/spec/look/button-family.ts";

const heights = {
  narrow: { xs: "2.25rem", sm: "2.5rem", md: "2.75rem", lg: "3rem" },
  wide: { xs: "2rem", sm: "2.25rem", md: "2.5rem" },
} as const;

function squareLooks(props: Props, length: string, width: keyof typeof heights): LookEntry[] {
  return (["width", "height"] as const).map((property) =>
    looks(iconButton(props), property, length, undefined, { media: { width } }),
  );
}

const sizeEntries: LookEntry[] = [
  ...(["narrow", "wide"] as const).flatMap((width) => [
    ...squareLooks({}, heights[width].sm, width),
    ...Object.entries(heights[width]).flatMap(([size, length]) => [
      ...squareLooks({ size }, length, width),
      ...squareLooks({ size: `input-${size}` }, length, width),
    ]),
  ]),
  ...["xs", "input-xs"].map((size) =>
    looks(iconButton({ size }), "transform", "scale(0.98)", undefined, { state: "pressed" }),
  ),
  ...["md", "input-md"].map((size) =>
    looks(iconButton({ size }), "transform", "scale(0.96)", undefined, { state: "pressed" }),
  ),
  looks(iconButton({}), "padding-inline-start", "0px"),
  looks(iconButton({}), "border-top-left-radius", "1.5rem"),
  looks(iconButton({ radius: "lg" }), "border-top-left-radius", "0.5rem"),
];

const { salmon } = testColours;
const givenColour = "oklch(0.45 0.15 260)";

const partEntries: LookEntry[] = [
  looks(iconButton({ variant: "outline", color: givenColour }), "border-top-color", givenColour),
  looks(iconButton({ style: { "--ai-bg": salmon } }), "background-color", salmon),
  looks(iconButton({ component: "a", href: "#icon-button" }), "text-decoration-line", "none"),
  looks(
    iconButton({ variant: "filled", color: salmon, "data-disabled": true }),
    "background-color",
    salmon,
    undefined,
    { state: "hover" },
  ),
  {
    fixture: unbuilt("IconButton.Group", { "aria-label": "Actions" }, [
      unbuilt("IconButton", { "aria-label": "One" }, iconButtonIcon),
      unbuilt("IconButton", { "aria-label": "Two" }, iconButtonIcon),
    ]),
    at: { of: "IconButton", part: "root" },
    property: "border-end-end-radius",
    value: "0px",
    status: "holds",
  },
];

export const iconButtonLook: LookSpec = [
  ...buttonFamilyLook(iconButton),
  ...sizeEntries,
  ...partEntries,
];
