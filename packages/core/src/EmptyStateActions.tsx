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
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    gap: tokens["--osechi-spacing-sm"],
    justifyContent: "var(--empty-state-body-align)",
  },
});

export type EmptyStateActionsProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<EmptyStateActionsProps>("EmptyStateActions")({});

export function EmptyStateActions(rawProps: EmptyStateActionsProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("EmptyStateActions", styles, props, {
    carried: useEmptyState("EmptyState.Actions").carried({ root: "actions" }),
  });
  return <div {...root} />;
}

EmptyStateActions.classes = { root: stableClass("EmptyStateActions", "root") };
EmptyStateActions.extend = extend<EmptyStateActionsProps>;
EmptyStateActions.withProps = withProps(EmptyStateActions);
