import * as stylex from "@stylexjs/stylex";
import { useEmptyState } from "#/src/empty-state-context.ts";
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
    color: tokens["--osechi-color-muted"],
    fontSize: "var(--empty-state-description-fz)",
    lineHeight: 1.55,
    margin: 0,
    maxWidth: "32rem",
    overflowWrap: "anywhere",
    textWrap: "pretty",
  },
});

export type EmptyStateDescriptionProps = ElementProps<"p", typeof styles>;

const defaults = defaultsOf<EmptyStateDescriptionProps>("EmptyStateDescription")({});

export function EmptyStateDescription(rawProps: EmptyStateDescriptionProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("EmptyStateDescription", styles, props, {
    carried: useEmptyState("EmptyState.Description").carried({ root: "description" }),
  });
  return <p {...root} />;
}

EmptyStateDescription.classes = { root: stableClass("EmptyStateDescription", "root") };
EmptyStateDescription.extend = extend<EmptyStateDescriptionProps>;
EmptyStateDescription.withProps = withProps(EmptyStateDescription);
