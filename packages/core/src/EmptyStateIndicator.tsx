import * as stylex from "@stylexjs/stylex";
import { useEmptyState } from "#/src/empty-state-context.ts";
import { PlacedInEmptyState } from "#/src/empty-state-indicators.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const withBackground = "[data-with-background]";

const styles = stylex.create({
  root: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [withBackground]: "var(--empty-state-indicator-bg)",
    },
    borderRadius: { default: null, [withBackground]: "50%" },
    boxSizing: "border-box",
    color: "var(--empty-state-indicator-color)",
    display: "flex",
    flexShrink: 0,
    fontSize: "var(--empty-state-indicator-size)",
    height: { default: null, [withBackground]: "2em" },
    justifyContent: "center",
    lineHeight: 1,
    width: { default: null, [withBackground]: "2em" },
  },
});

export type EmptyStateIndicatorProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<EmptyStateIndicatorProps>("EmptyStateIndicator")({});

export function EmptyStateIndicator(rawProps: EmptyStateIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const emptyState = useEmptyState("EmptyState.Indicator");
  const { root } = createParts("EmptyStateIndicator", styles, props, {
    carried: emptyState.carried({ root: "indicator" }),
    mod: () => ({ "with-background": emptyState.withBackground() }),
    fallback: { "aria-hidden": () => "true" },
  });
  return (
    <PlacedInEmptyState>
      <div {...root} />
    </PlacedInEmptyState>
  );
}

EmptyStateIndicator.classes = { root: stableClass("EmptyStateIndicator", "root") };
EmptyStateIndicator.extend = extend<EmptyStateIndicatorProps>;
EmptyStateIndicator.withProps = withProps(EmptyStateIndicator);
