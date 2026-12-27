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
  return condition === "default" ? own : `${own}${condition}`;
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
  ...excused(
    "edge",
    "--osechi-color-separator",
    "--osechi-color-body",
    bothSchemes,
    rootOf("CardSection"),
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
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("WeekdaysRow", "weekday", "default"),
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
    componentPart("TimePicker", "presetsGroupLabel", "default"),
  ).map((exception) => ({ ...exception, checkedByAxe: true as const })),
  ...["control", "presetControl"].flatMap((part) =>
    (
      [
        ["6", "[data-active]"],
        ["7", "[data-active]:hover"],
        ["7", "[data-active]:active"],
      ] as const
    ).flatMap(([shade, condition]) =>
      excused(
        "text",
        paletteToken("primary", contrastShade),
        paletteToken("primary", shade),
        bothSchemes,
        componentPart("TimePicker", part, condition),
      ),
    ),
  ),
  ...excused("edge", border, "--osechi-color-body", bothSchemes, rootOf("ModalContent")),
  ...excused("edge", border, "--osechi-color-surface", bothSchemes, rootOf("Paper")),
  ...(["primary", "blue", "red"] as const).flatMap((palette) =>
    excused(
      "text",
      paletteToken(palette, contrastShade),
      paletteToken(palette, "6"),
      bothSchemes,
      inPalette(palette, rootOf("ProgressSection")),
    ),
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
  ...excused("edge", border, "--osechi-color-body", bothSchemes, rootOf("TabsList")),
  ...["control", "playControl"].flatMap((part) =>
    excused(
      "edge",
      border,
      "--osechi-color-surface",
      bothSchemes,
      componentPart("Carousel", part, "default"),
    ),
  ),
  ...excused(
    "edge",
    border,
    "--osechi-color-body",
    bothSchemes,
    componentPart("Input", "input", "default"),
  ),
  ...[
    componentPart("Checkbox", "input", "default"),
    rootOf("CheckboxCard"),
    rootOf("CheckboxIndicator"),
    componentPart("Radio", "radio", "default"),
    rootOf("RadioCard"),
    rootOf("RadioIndicator"),
  ].flatMap((part) => excused("edge", border, "--osechi-color-body", bothSchemes, part)),
  ...filledEdgesOnThePage.flatMap(([palette, schemes]) =>
    excused(
      "edge",
      paletteToken(palette, "6"),
      "--osechi-color-body",
      schemes,
      variantPart(palette, "filled"),
    ),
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
    "--osechi-color-surface",
    bothSchemes,
    componentPart("TimeGrid", "control", "default"),
  ),
  ...[":hover", ":active"].flatMap((pointed) =>
    excused(
      "edge",
      border,
      "--osechi-color-body",
      bothSchemes,
      componentPart("TimeGrid", "control", `${pointed}:not(:disabled, [data-disabled])`),
    ),
  ),
  ...excused(
    "text",
    paletteToken("primary", contrastShade),
    paletteToken("primary", "6"),
    bothSchemes,
    componentPart("TimeGrid", "control", "[data-active]"),
  ),
  ...[":hover", ":active"].flatMap((pointed) =>
    excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "7"),
      bothSchemes,
      componentPart(
        "TimeGrid",
        "control",
        `[data-active]${pointed}:not(:disabled, [data-disabled])`,
      ),
    ),
  ),
];

const labelClasses = [
  stableClass("Alert", "label"),
  stableClass("Badge", "label"),
  stableClass("Button", "label"),
  stableClass("IconButton", "icon"),
  stableClass("ProgressLabel", "root"),
];

const inactiveText = [
  `${componentPart("Pill", rootPart, "[data-disabled]")} ${componentPart("Pill", "label", "default")}`,
];

function textClassesIn(selector: string): string[] {
  return selector.includes(`[${variantAttribute}="filled"]`)
    ? [...labelClasses, stableClass("Alert", "message")]
    : labelClasses;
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
        `:not(${selector})${textClassesIn(selector)
          .map((label) => `:not(${selector} .${label})`)
          .join("")}`,
    )
    .join("")}${inactiveText.map((part) => `:not(${part})`).join("")}`,
};
