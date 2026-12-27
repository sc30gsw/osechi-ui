import {
  colorClass,
  type ColorVariant,
  contrastShade,
  type Palette,
  paletteClass,
  paletteToken,
  type Shade,
  shadeClass,
  variantAttribute,
} from "#/packages/core/src/color-table.ts";
import { colorSchemeAttribute, defaultColorScheme } from "#/packages/core/src/color-schemes.ts";
import { stableClass } from "#/packages/core/src/stable-class.ts";

type Scheme = "light" | "dark";
export type ContrastKind = "text" | "edge";

type ContrastException = {
  readonly foreground: string;
  readonly background: string;
  readonly scheme: Scheme;
  readonly kind: ContrastKind;
  readonly drawnIn: string;
  readonly checkedByAxe?: true;
};

const bothSchemes: readonly Scheme[] = ["light", "dark"];
const rootPart = "root";

export function inScheme(scheme: Scheme, part: string): string {
  const other = bothSchemes.find((each) => each !== scheme);
  const own = `[${colorSchemeAttribute}="${scheme}"]`;
  const theOther = `[${colorSchemeAttribute}="${other}"]`;
  const nearest = `${own} ${part}:not(${own} ${theOther} ${part})`;
  return scheme === defaultColorScheme ? `${part}:not(${theOther} ${part}), ${nearest}` : nearest;
}

export function variantPart(palette: Palette | undefined, variant: string): string {
  const named = palette === undefined ? colorClass : paletteClass(palette);
  return `.${named}[${variantAttribute}="${variant}"]:not(.${shadeClass})`;
}

export function componentPart(component: string, part: string, condition: string): string {
  const own = `.${stableClass(component, part)}`;
  if (condition === "default") return own;
  return part === rootPart
    ? `${own}${condition}`
    : `.${stableClass(component, rootPart)}${condition} ${own}`;
}

export function inPalette(palette: Palette, part: string): string {
  return `${part}.${paletteClass(palette)}:not(.${shadeClass})`;
}

function rootOf(component: string): string {
  return componentPart(component, rootPart, "default");
}

function excused(
  kind: ContrastKind,
  foreground: string,
  background: string,
  schemes: readonly Scheme[],
  part: string,
): ContrastException[] {
  return schemes.map((scheme) => ({
    foreground,
    background,
    scheme,
    kind,
    drawnIn: inScheme(scheme, part),
  }));
}

function inVariant(
  palette: Palette,
  variant: ColorVariant,
  pairs: readonly (readonly [foreground: Shade, background: Shade, schemes: readonly Scheme[]])[],
): ContrastException[] {
  const own = palette;
  return pairs.flatMap(([foreground, background, schemes]) =>
    excused(
      "text",
      paletteToken(own, foreground),
      paletteToken(own, background),
      schemes,
      variantPart(palette, variant),
    ),
  );
}

const border = "--osechi-color-border";

const filledEdgesOnThePage: readonly (readonly [Palette, readonly Scheme[]])[] = [
  ["gray", bothSchemes],
  ["green", ["light"]],
  ["lime", ["light"]],
  ["yellow", ["light"]],
];

export const contrastExceptions: readonly ContrastException[] = [
  ...(["primary", "blue"] as const).flatMap((palette) => [
    ...inVariant(palette, "filled", [
      [contrastShade, "6", bothSchemes],
      [contrastShade, "7", bothSchemes],
    ]),
    ...inVariant(palette, "light", [["9", "2", ["light"]]]),
    ...inVariant(palette, "gradient", [[contrastShade, "6", bothSchemes]]),
  ]),
  ...inVariant("red", "filled", [
    [contrastShade, "6", bothSchemes],
    [contrastShade, "7", bothSchemes],
  ]),
  ...inVariant("red", "gradient", [[contrastShade, "6", bothSchemes]]),
  ...inVariant("green", "light", [
    ["9", "1", ["light"]],
    ["9", "2", ["light"]],
  ]),
  ...inVariant("green", "subtle", [["9", "1", ["light"]]]),
  ...excused(
    "edge",
    border,
    "--osechi-color-surface",
    bothSchemes,
    variantPart(undefined, "default"),
  ),
  ...excused("edge", border, "--osechi-color-body", bothSchemes, variantPart(undefined, "default")),
  ...excused("edge", border, "--osechi-color-surface", bothSchemes, variantPart(undefined, "dot")),
  ...filledEdgesOnThePage.flatMap(([palette, schemes]) =>
    excused(
      "edge",
      paletteToken(palette, "6"),
      "--osechi-color-body",
      schemes,
      variantPart(palette, "filled"),
    ),
  ),
  ...excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("AccordionControl", "chevron", "default"),
  ),
  ...excused(
    "edge",
    "--osechi-color-separator",
    "--osechi-color-body",
    bothSchemes,
    componentPart(
      "AccordionItem",
      rootPart,
      ':is([data-variant="default"], [data-variant="contained"]):not(:last-child)',
    ),
  ),
  ...excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("AccordionPanel", "content", "default"),
  ),
  ...["default", "white"].flatMap((variant) =>
    excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("Alert", "message", `[data-variant="${variant}"]`),
    ).map((exception) => ({ ...exception, checkedByAxe: true as const })),
  ),
  ...excused(
    "edge",
    "--osechi-color-separator",
    "--osechi-color-body",
    bothSchemes,
    rootOf("CardSection"),
  ),
  ...[
    componentPart("Checkbox", "input", "default"),
    rootOf("CheckboxCard"),
    rootOf("CheckboxIndicator"),
  ].flatMap((part) => excused("edge", border, "--osechi-color-body", bothSchemes, part)),
  ...excused(
    "text",
    paletteToken("primary", contrastShade),
    paletteToken("primary", "6"),
    bothSchemes,
    componentPart("Day", rootPart, "[data-selected]"),
  ),
  ...excused(
    "text",
    paletteToken("primary", contrastShade),
    paletteToken("primary", "7"),
    bothSchemes,
    componentPart("Day", rootPart, "[data-selected]:hover:not(:disabled, [data-static])"),
  ),
  ...excused(
    "text",
    paletteToken("primary", "9"),
    paletteToken("primary", "2"),
    ["light"],
    componentPart(
      "Day",
      rootPart,
      "[data-highlight-today][data-today]:not([data-selected]):not([data-in-range]):hover:not(:disabled, [data-static], [data-disabled])",
    ),
  ),
  ...excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart(
      "Day",
      rootPart,
      "[data-outside]:not([data-selected]):not([data-highlight-today][data-today]:not([data-in-range]))",
    ),
  ),
  ...["root", "label::before", "label::after"].flatMap((part) =>
    excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-body",
      bothSchemes,
      componentPart("Divider", part, "default"),
    ),
  ),
  ...excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("Divider", "label", "default"),
  ),
  ...excused("edge", border, "--osechi-color-surface", bothSchemes, rootOf("Dropzone")),
  ...excused(
    "edge",
    border,
    "--osechi-color-surface-secondary",
    bothSchemes,
    componentPart(
      "Dropzone",
      rootPart,
      "[data-activate-on-click]:not([data-loading]):not([data-accept], [data-reject]):hover",
    ),
  ),
  ...excused(
    "edge",
    border,
    "--osechi-color-body",
    bothSchemes,
    componentPart("Fieldset", rootPart, '[data-variant="default"]'),
  ),
  ...excused(
    "edge",
    border,
    "--osechi-color-surface",
    bothSchemes,
    componentPart("Fieldset", rootPart, '[data-variant="filled"]'),
  ),
  ...excused(
    "edge",
    border,
    "--osechi-color-body",
    bothSchemes,
    componentPart("Input", "input", "default"),
  ),
  ...excused("edge", border, "--osechi-color-body", bothSchemes, rootOf("ModalContent")),
  ...excused("edge", border, "--osechi-color-surface", bothSchemes, rootOf("Paper")),
  ...excused(
    "text",
    paletteToken("primary", contrastShade),
    paletteToken("primary", "6"),
    bothSchemes,
    componentPart("PickerControl", rootPart, "[data-selected]"),
  ),
  ...excused(
    "text",
    paletteToken("primary", contrastShade),
    paletteToken("primary", "7"),
    bothSchemes,
    componentPart("PickerControl", rootPart, "[data-selected]:hover"),
  ),
  ...[rootPart, "arrow"].flatMap((part) =>
    excused(
      "edge",
      border,
      "--osechi-color-overlay",
      bothSchemes,
      componentPart("PopoverDropdown", part, "default"),
    ),
  ),
  ...(["primary", "blue", "red"] as const).flatMap((palette) =>
    excused(
      "text",
      paletteToken(palette, contrastShade),
      paletteToken(palette, "6"),
      bothSchemes,
      inPalette(palette, rootOf("ProgressSection")),
    ),
  ),
  ...[
    componentPart("Radio", "radio", "default"),
    rootOf("RadioCard"),
    rootOf("RadioIndicator"),
  ].flatMap((part) => excused("edge", border, "--osechi-color-body", bothSchemes, part)),
  ...excused(
    "edge",
    border,
    "--osechi-color-surface",
    bothSchemes,
    componentPart("TabsIndicator", rootPart, '[data-variant="outline"]'),
  ),
  ...excused(
    "edge",
    border,
    "--osechi-color-surface",
    bothSchemes,
    componentPart("TabsIndicator", rootPart, '[data-variant="enclosed"]'),
  ),
  ...excused("edge", border, "--osechi-color-body", bothSchemes, rootOf("TabsList")),
  ...excused(
    "edge",
    border,
    "--osechi-color-surface",
    bothSchemes,
    componentPart("TabsPanel", rootPart, "[data-open]"),
  ),
  ...["outline", "enclosed"].flatMap((variant) =>
    excused(
      "edge",
      border,
      "--osechi-color-surface",
      bothSchemes,
      componentPart(
        "TabsTab",
        rootPart,
        `[data-selected]:not([data-indicated])[data-variant="${variant}"]`,
      ),
    ),
  ),
  ...excused(
    "text",
    paletteToken("primary", contrastShade),
    paletteToken("primary", "6"),
    bothSchemes,
    componentPart(
      "TabsTab",
      rootPart,
      '[data-selected]:not([data-indicated])[data-variant="pill-compact"]',
    ),
  ),
  ...excused(
    "text",
    paletteToken("primary", contrastShade),
    "--osechi-color-body",
    ["light"],
    componentPart(
      "TabsTab",
      rootPart,
      '[data-selected][data-indicated][data-variant="pill-compact"]',
    ),
  ),
  ...excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("TabsTab", rootPart, ":not([data-selected])"),
  ),
  ...excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("TimeInput", "input::-webkit-datetime-edit-text", "default"),
  ),
  ...excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("WeekdaysRow", "weekday", "default"),
  ),
];

const labelParts = [
  componentPart("Alert", "label", "default"),
  componentPart("Badge", "label", "default"),
  componentPart("Button", "label", "default"),
  componentPart("IconButton", "icon", "default"),
  componentPart("ProgressLabel", rootPart, "default"),
  componentPart("TabsTab", "label", "default"),
  `${componentPart("TabsTab", "label", "default")} *`,
  componentPart("TabsTab", "tabSection", "default"),
  `${componentPart("TabsTab", "tabSection", "default")} *`,
];

const inactiveText = [componentPart("Pill", "label", "[data-disabled]")];

function textPartsIn(selector: string): string[] {
  return selector.includes(`[${variantAttribute}="filled"]`)
    ? [...labelParts, componentPart("Alert", "message", "default")]
    : labelParts;
}

const betweenSelectors = /, (?![^(]*\))/;
const pseudoClassAxeCannotRead = /:(?!not\(|is\()/;

export const colorContrastRule = {
  id: "color-contrast",
  selector: `*${[
    ...new Set(
      contrastExceptions
        .filter(({ checkedByAxe, kind }) => kind === "text" && !checkedByAxe)
        .flatMap(({ drawnIn }) => drawnIn.split(betweenSelectors))
        .filter((selector) => !pseudoClassAxeCannotRead.test(selector)),
    ),
  ]
    .map(
      (selector) =>
        `:not(${selector})${textPartsIn(selector)
          .map((part) => `:not(${selector} ${part})`)
          .join("")}`,
    )
    .join("")}${inactiveText.map((part) => `:not(${part})`).join("")}`,
};
