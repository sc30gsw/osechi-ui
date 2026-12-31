import { looks } from "#/spec/fixtures.ts";
import type {
  GapItem,
  LookEntry,
  LookFixture,
  LookProperty,
  LookSpec,
  Props,
  Scheme,
  State,
} from "#/spec/format.ts";
import {
  functionalReference,
  mix,
  motion,
  schemes,
  statuses,
  type Tokens,
  visualReference,
} from "#/spec/look/reference.ts";

type Member = (props: Props) => LookFixture;

type Row = {
  readonly background?: string;
  readonly backgroundImage?: string;
  readonly text: string;
  readonly border?: string;
  readonly hover?: string;
  readonly hoverOpacity?: string;
  readonly shadow?: string;
};

const variants = [
  "filled",
  "light",
  "outline",
  "subtle",
  "default",
  "transparent",
  "white",
  "gradient",
] as const;

type Variant = (typeof variants)[number];

type Raised = { readonly background: string; readonly hover: string; readonly shadow?: string };

export const raised: Record<Scheme, Raised> = {
  light: {
    background: visualReference.light.surface,
    hover: visualReference.light.neutral,
    shadow:
      "0 0 2px 0 oklch(0 0 0 / 0.12), 0 1px 2px 0 oklch(0 0 0 / 0.12), 0 2px 4px 0 oklch(0 0 0 / 0.12)",
  },
  dark: {
    background: visualReference.dark.neutral,
    hover: mix(visualReference.dark.neutral, 96, visualReference.dark.neutralForeground, 4),
  },
};

function rowsOf(tokens: Tokens, scheme: Scheme): Record<Variant, Row> {
  const { defaultGradient } = functionalReference;
  return {
    filled: {
      background: tokens.accent,
      text: tokens.accentForeground,
      hover: mix(tokens.accent, 90, tokens.accentForeground, 10),
    },
    light: {
      background: mix(tokens.accent, tokens.soft, "transparent"),
      text: mix(
        tokens.accent,
        tokens.softForeground[0],
        tokens.foreground,
        tokens.softForeground[1],
      ),
      hover: mix(tokens.accent, tokens.softHover, "transparent"),
    },
    outline: {
      background: "transparent",
      text: tokens.accent,
      border: tokens.accent,
      hover: mix(tokens.accent, 5, "transparent"),
    },
    subtle: {
      background: "transparent",
      text: tokens.accent,
      hover: mix(tokens.accent, tokens.soft, "transparent"),
    },
    default: {
      ...raised[scheme],
      text: tokens.neutralForeground,
    },
    transparent: {
      background: "transparent",
      text: tokens.accent,
      hover: "transparent",
      hoverOpacity: statuses.hoveredOpacity,
    },
    white: {
      background: tokens.surface,
      text: tokens.accent,
      hover: mix(tokens.surface, 92, tokens.foreground, 8),
    },
    gradient: {
      backgroundImage: `linear-gradient(${defaultGradient.deg}, ${defaultGradient.from}, ${defaultGradient.to})`,
      text: tokens.accentForeground,
    },
  };
}

type Cell = { readonly variant: Variant; readonly state: State; readonly property: LookProperty };

const cellKeys = ["variant", "state", "property"] as const;

const waiting: readonly (readonly [Partial<Cell>, GapItem])[] = [
  [{ variant: "outline", state: "rest", property: "color" }, "Button 22"],
  [{ variant: "outline", state: "rest", property: "border-top-color" }, "Button 22"],
  [{ variant: "outline", state: "hover", property: "background-color" }, "Button 22"],
  [{ variant: "outline", state: "pressed", property: "background-color" }, "Button 22"],
  [{ variant: "subtle", state: "rest", property: "color" }, "Button 22"],
  [{ variant: "transparent", state: "rest", property: "color" }, "Button 22"],
  [{ variant: "white", state: "rest", property: "color" }, "Button 22"],
  [{ variant: "white", state: "hover", property: "background-color" }, "Button 22"],
  [{ variant: "white", state: "pressed", property: "background-color" }, "Button 22"],
];

function waitsOn(cell: Cell): GapItem | undefined {
  return waiting.find(([match]) =>
    cellKeys.every((key) => match[key] === undefined || match[key] === cell[key]),
  )?.[1];
}

function variantEntry(
  member: Member,
  variant: Variant,
  scheme: Scheme,
  state: State,
  property: LookProperty,
  value: string,
  disabled: boolean,
): LookEntry {
  const requires = { attribute: "data-variant", value: variant };
  return {
    ...looks(
      member(disabled ? { variant, disabled } : { variant }),
      property,
      value,
      waitsOn({ variant, state, property }),
      {
        state,
        scheme,
      },
    ),
    requires,
  };
}

function gridOf(member: Member, variant: Variant, scheme: Scheme): LookEntry[] {
  const row = rowsOf(visualReference[scheme], scheme)[variant];
  const at = (state: State, property: LookProperty, value: string | undefined, disabled = false) =>
    value === undefined
      ? []
      : [variantEntry(member, variant, scheme, state, property, value, disabled)];
  return [
    ...at("rest", "background-color", row.background),
    ...at("rest", "background-image", row.backgroundImage),
    ...at("rest", "box-shadow", row.shadow),
    ...at("rest", "color", row.text),
    ...at("rest", "border-top-color", row.border),
    ...at("hover", "background-color", row.hover),
    ...at("hover", "opacity", row.hoverOpacity),
    ...at("pressed", "background-color", row.hover),
    ...at("pressed", "transform", statuses.pressedScale),
    ...at("focus-visible", "outline-style", "solid"),
    ...at("focus-visible", "outline-width", statuses.focusRingWidth),
    ...at("focus-visible", "outline-offset", statuses.focusRingOffset),
    ...at("focus-visible", "outline-color", visualReference[scheme].accent),
    ...at("rest", "opacity", statuses.disabledOpacity, true),
  ];
}

const statusEntriesOf = (member: Member) =>
  schemes.flatMap((scheme) => [
    looks(member({ variant: "filled", disabled: true }), "cursor", "not-allowed", undefined, {
      scheme,
    }),
    looks(member({ variant: "filled", disabled: true }), "pointer-events", "auto", undefined, {
      scheme,
    }),
    ...[{ disabled: true }, { "data-disabled": true }].flatMap((disabled) => [
      ...(["hover", "pressed"] as const).map((state) =>
        looks(
          member({ variant: "filled", ...disabled }),
          "background-color",
          visualReference[scheme].accent,
          undefined,
          { scheme, state },
        ),
      ),
      ...(["hover", "pressed"] as const).map((state) =>
        looks(
          member({ variant: "transparent", ...disabled }),
          "opacity",
          statuses.disabledOpacity,
          undefined,
          { scheme, state },
        ),
      ),
      looks(member({ variant: "filled", ...disabled }), "transform", "none", undefined, {
        scheme,
        state: "pressed",
      }),
    ]),
    looks(
      member({ variant: "filled", "data-disabled": true }),
      "opacity",
      statuses.disabledOpacity,
      undefined,
      { scheme },
    ),
    looks(
      member({ variant: "filled", "data-disabled": true }),
      "cursor",
      "not-allowed",
      undefined,
      {
        scheme,
      },
    ),
    looks(member({ variant: "filled", loading: true }), "pointer-events", "none", undefined, {
      scheme,
    }),
  ]);

const motionEntriesOf = (member: Member) => [
  looks(member({}), "transition-property", "transform, background-color, box-shadow"),
  looks(member({}), "transition-duration", `${motion.press}, ${motion.colour}, ${motion.colour}`),
  looks(member({}), "transition-timing-function", `${motion.smooth}, ${motion.out}, ${motion.out}`),
  looks(member({}), "transition-property", "none", undefined, { media: { reducedMotion: true } }),
];

export function buttonFamilyLook(member: Member): LookSpec {
  return [
    ...variants.flatMap((variant) => schemes.flatMap((scheme) => gridOf(member, variant, scheme))),
    ...statusEntriesOf(member),
    ...motionEntriesOf(member),
  ];
}
