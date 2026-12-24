import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { useCard } from "#/src/card-context.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const nativeControl = ":is(:enabled, :disabled)";
const takesFocus = ":is(:any-link, :enabled, :disabled, [tabindex])";
const vertical = '[data-card] > [data-orientation="vertical"]';
const horizontal = '[data-card] > [data-orientation="horizontal"]';
const notAfterASection = ":not(:first-child, [data-card-section] + *)";
const toTheEdge = "calc(var(--card-padding) * -1)";

const styles = stylex.create({
  root: {
    borderBlockEndWidth: {
      default: 0,
      [`:is(${vertical}[data-with-border]:not(:last-child))`]: "1px",
    },
    borderBlockStartWidth: {
      default: 0,
      [`:is(${vertical}[data-with-border]${notAfterASection})`]: "1px",
    },
    borderColor: tokens["--osechi-color-separator"],
    borderInlineEndWidth: {
      default: 0,
      [`:is(${horizontal}[data-with-border]:not(:last-child))`]: "1px",
    },
    borderInlineStartWidth: {
      default: 0,
      [`:is(${horizontal}[data-with-border]${notAfterASection})`]: "1px",
    },
    borderStyle: "solid",
    boxSizing: "border-box",
    color: "inherit",
    display: "block",
    font: {
      default: null,
      [nativeControl]: "inherit",
    },
    isolation: {
      default: null,
      [takesFocus]: "isolate",
    },
    marginBlockEnd: {
      default: null,
      [`:is(${vertical}:last-child, ${horizontal})`]: toTheEdge,
    },
    marginBlockStart: {
      default: null,
      [`:is(${vertical}:first-child, ${horizontal})`]: toTheEdge,
    },
    marginInlineEnd: {
      default: toTheEdge,
      [`:is(${horizontal}:not(:last-child))`]: 0,
    },
    marginInlineStart: {
      default: toTheEdge,
      [`:is(${horizontal}:not(:first-child))`]: 0,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    paddingBlock: {
      default: null,
      [`:is(${horizontal}[data-inherit-padding])`]: "var(--card-padding)",
    },
    paddingInline: {
      default: null,
      [`:is(${vertical}[data-inherit-padding])`]: "var(--card-padding)",
    },
    position: {
      default: null,
      [takesFocus]: "relative",
    },
    textDecoration: "none",
    "::after": {
      borderRadius: "inherit",
      content: {
        default: null,
        [`${takesFocus}:focus-visible`]: '""',
      },
      inset: 0,
      outline: "inherit",
      outlineOffset: "inherit",
      pointerEvents: "none",
      position: "absolute",
      zIndex: 2147483647,
    },
  },
});

export type CardSectionProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Draws a line of one pixel between the section and what is before and after it, and none at the card's edge. Between two sections, only the first draws it. */
    withBorder?: boolean;
    /** Lines the section's content up with the card's other content, by the card's `padding`. */
    inheritPadding?: boolean;
  }
>;

const defaults = defaultsOf<CardSectionProps>("CardSection")({ component: "div" });

export function CardSection<T extends ValidComponent = "div">(
  props: CardSectionProps<T>,
): JSX.Element;
export function CardSection(props: CardSectionProps): JSX.Element;
export function CardSection<T extends ValidComponent = "div">(rawProps: CardSectionProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const card = useCard();
  const { root } = createParts("CardSection", styles, props, {
    keep: ["inheritPadding", "withBorder"],
    mod: () => ({
      cardSection: true,
      orientation: card.orientation(),
      withBorder: props.withBorder,
      inheritPadding: props.inheritPadding,
    }),
    carried: card.section,
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root} />;
}

CardSection.classes = { root: stableClass("CardSection", "root") };
CardSection.extend = extend<CardSectionProps>;
const generic: <T extends ValidComponent = "div">(props: CardSectionProps<T>) => JSX.Element =
  CardSection;
CardSection.withProps = withProps(generic);
