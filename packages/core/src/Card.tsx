import type { JSX, ValidComponent } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { CardContext, type CardOrientation } from "#/src/card-context.ts";
import { cardVariables } from "#/src/Card.variables.ts";
import { CardSection } from "#/src/CardSection.tsx";
import { Paper, type PaperProps } from "#/src/Paper.tsx";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--card-padding": tokens["--osechi-spacing-md"],
    display: { default: null, "[data-orientation]": "flex" },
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
    shadow?: PaperProps["shadow"];
    radius?: PaperProps["radius"];
    withBorder?: PaperProps["withBorder"];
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

export function Card<T extends ValidComponent = "div">(props: CardProps<T>): JSX.Element;
export function Card(props: CardProps): JSX.Element;
export function Card(rawProps: CardProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(cardVariables, styles, props, {
    keep: ["children", "orientation"],
    variables: { "card-padding": "padding" },
    mod: () => ({ card: true, orientation: props.orientation }),
    wraps: Object.keys(Paper.classes),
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
Card.extend = extend<CardProps>;
const generic: <T extends ValidComponent = "div">(props: CardProps<T>) => JSX.Element = Card;
Card.withProps = withProps(generic);
