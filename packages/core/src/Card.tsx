import type { JSX, ValidComponent } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { CardContext, type CardOrientation } from "#/src/card-context.ts";
import { cardVariables } from "#/src/Card.variables.ts";
import { CardSection } from "#/src/CardSection.tsx";
import { Paper } from "#/src/Paper.tsx";
import type { paperVariables } from "#/src/Paper.variables.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--card-padding": tokens["--osechi-spacing-md"],
    boxShadow: {
      default: null,
      "[data-card]:not([data-with-border])": `var(--paper-shadow, ${tokens["--osechi-shadow-xs"]})`,
    },
    display: { default: null, "[data-card]": "flex" },
    flexDirection: {
      default: "column",
      '[data-orientation="horizontal"]': "row",
    },
    overflow: "hidden",
    padding: "var(--card-padding)",
    position: "relative",
  },
});

export type CardProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** A key of the `shadow` scale or any CSS `box-shadow`. A thin edge and a faint shadow unless given, and nothing beside `withBorder`. */
    shadow?: VariableProp<
      typeof paperVariables,
      "paper-shadow",
      ScaleKey<"shadow"> | (string & {})
    >;
    /** The theme's `defaultRadius` unless given, and the `3xl` radius up to 2rem when the theme has none. */
    radius?: VariableProp<typeof paperVariables, "paper-radius">;
    /** Draws a border of one pixel around the card. */
    withBorder?: boolean;
    /** The space inside the card, which each `Card.Section` reaches over to the card's edge. */
    padding?: VariableProp<typeof cardVariables, "card-padding">;
    /** Lays the children out in a column or in a row. A `Card.Section` follows it. */
    orientation?: CardOrientation;
  },
  "section"
>;

const defaults = defaultsOf<CardProps>(cardVariables)({
  component: "div",
  orientation: "vertical",
});

const rootVariables = rootVariablesOf(cardVariables, defaults, {
  variables: { "card-padding": "padding" },
});

export function Card<T extends ValidComponent = "div">(props: CardProps<T>): JSX.Element;
export function Card(props: CardProps): JSX.Element;
export function Card(rawProps: CardProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(cardVariables, styles, props, {
    keep: ["children", "orientation"],
    ...rootVariables,
    mod: () => ({ card: true, orientation: props.orientation }),
    wraps: [],
  });
  const context = {
    orientation: () => props.orientation,
    section: {
      component: "Card",
      from: props,
      parts: { root: "section" },
      theme: useTheme(),
      passesUnstyled: true,
    },
  };
  return (
    <Paper
      {...root}
      component={props.component}
      renderRoot={props.renderRoot}
      size={props.size}
      variant={props.variant}
    >
      <CardContext value={context}>{props.children}</CardContext>
    </Paper>
  );
}

Card.Section = CardSection;

Card.classes = { root: stableClass("Card", "root"), section: stableClass("Card", "section") };
Card.varsResolver = varsResolverOf(cardVariables, defaults, rootVariables);
Card.extend = extend<CardProps>;
const generic: <T extends ValidComponent = "div">(props: CardProps<T>) => JSX.Element = Card;
Card.withProps = withProps(generic);
