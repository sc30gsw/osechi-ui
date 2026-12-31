import * as stylex from "@stylexjs/stylex";
import { dynamic } from "@solidjs/web";
import { useEmptyState } from "#/src/empty-state-context.ts";
import { headingOf, type HeadingOrder, headingOrders } from "#/src/headings.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    color: tokens["--osechi-color-text"],
    fontSize: "var(--empty-state-title-fz)",
    fontWeight: 600,
    lineHeight: 1.3,
    margin: 0,
    overflowWrap: "anywhere",
    textWrap: "balance",
  },
});

export type EmptyStateTitleProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Makes the title a heading of this level, `h1` to `h6`, with the same look. It is a `div` unless given. */
    order?: HeadingOrder;
  }
>;

const defaults = defaultsOf<EmptyStateTitleProps>("EmptyStateTitle")({});

export function EmptyStateTitle(rawProps: EmptyStateTitleProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("EmptyStateTitle", styles, props, {
    keep: ["order"],
    carried: useEmptyState("EmptyState.Title").carried({ root: "title" }),
  });
  const Element = dynamic(() => {
    const order = headingOrders.find((level) => level === props.order);
    return order === undefined ? "div" : headingOf(order);
  });
  return <Element {...root} />;
}

EmptyStateTitle.classes = { root: stableClass("EmptyStateTitle", "root") };
EmptyStateTitle.extend = extend<EmptyStateTitleProps>;
EmptyStateTitle.withProps = withProps(EmptyStateTitle);
