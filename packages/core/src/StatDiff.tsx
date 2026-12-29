import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, Show } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useStat } from "#/src/stat-context.ts";
import {
  directionLabel,
  directionOf,
  percentText,
  roundedDiff,
  sentimentOf,
  type StatDiffLabels,
  type StatDirection,
} from "#/src/stat-diff-text.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { VisuallyHidden } from "#/src/VisuallyHidden.tsx";

const styles = stylex.create({
  root: {
    alignItems: "center",
    alignSelf: "flex-start",
    color: {
      default: tokens["--osechi-color-muted"],
      '[data-sentiment="positive"]': tokens["--osechi-color-green-8"],
      '[data-sentiment="negative"]': tokens["--osechi-color-red-8"],
    },
    display: "inline-flex",
    fontSize: "var(--stat-diff-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    gap: "0.1875rem",
    lineHeight: 1.2,
  },
  diffIcon: {
    height: "0.85em",
    width: "0.85em",
  },
});

const arrows = { up: "M8 4 13 11H3Z", down: "M3 5H13L8 12Z" };

export type StatDiffProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The change. Above zero it points up, below zero down, and at zero it has no arrow. The written percentage decides that after rounding, so that 0.04 has no arrow; with a `formatter` or `children` the exact value does. `NaN` and an infinity are not written. */
    value?: number;
    /** Which way is good, and green; the other is red. `none` keeps both grey. That of the `Stat` around it unless given, then that of the theme, then `up`. */
    positiveDirection?: StatDirection;
    /** Writes the change in place of a signed percentage with one decimal at most, such as `+12.4%`. */
    formatter?: (value: number) => JSX.Element;
    /** Shows the arrow. */
    withIcon?: boolean;
    /** The words a screen reader reads after the change, to translate them. */
    labels?: StatDiffLabels;
    /** Shown in place of the written change. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<StatDiffProps>("StatDiff")({ withIcon: true });

export function StatDiff(rawProps: StatDiffProps) {
  const props = withDefaults(defaults, rawProps);
  const stat = useStat("Stat.Diff");
  const given = children(() => props.children);
  const isWritten = () => !rendersSomething(given()) && props.formatter === undefined;
  const diff = createMemo(() => {
    const value = props.value;
    if (value === undefined || !Number.isFinite(value)) return undefined;
    return { value: isWritten() ? roundedDiff(value) : value };
  });
  const direction = () => directionOf(diff()?.value ?? 0);
  const arrow = () => {
    const pointing = direction();
    return props.withIcon && pointing !== "none" ? arrows[pointing] : undefined;
  };
  const { root, part } = createParts("StatDiff", styles, props, {
    keep: ["children", "formatter", "labels", "positiveDirection", "value", "withIcon"],
    mod: () => ({
      direction: direction(),
      sentiment: sentimentOf(
        direction(),
        rawProps.positiveDirection ?? stat.positiveDirection() ?? props.positiveDirection ?? "up",
      ),
    }),
    carried: stat.carried({ root: "diff", diffIcon: "diffIcon" }),
  });
  return (
    <div {...root}>
      <Show when={arrow()}>
        {(path) => (
          <svg {...part("diffIcon")} viewBox="0 0 16 16" aria-hidden="true">
            <path d={path()} fill="currentColor" />
          </svg>
        )}
      </Show>
      <Show
        when={rendersSomething(given())}
        fallback={
          <Show when={diff()}>
            {(shown) => <bdi dir="ltr">{(props.formatter ?? percentText)(shown().value)}</bdi>}
          </Show>
        }
      >
        {given()}
      </Show>
      <Show when={diff()}>
        <VisuallyHidden>{` ${directionLabel(direction(), props.labels)}`}</VisuallyHidden>
      </Show>
    </div>
  );
}

StatDiff.classes = {
  root: stableClass("StatDiff", "root"),
  diffIcon: stableClass("StatDiff", "diffIcon"),
};
StatDiff.extend = extend<StatDiffProps>;
StatDiff.withProps = withProps(StatDiff);
