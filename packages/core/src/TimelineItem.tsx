import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show, untrack } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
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
import type { VariableProp } from "#/src/style-props.ts";
import { useTimeline } from "#/src/timeline-context.ts";
import { stepAt } from "#/src/timeline-steps.ts";
import { timelineItemVariables } from "#/src/TimelineItem.variables.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const alternate = "[data-alternate]";

const styles = stylex.create({
  root: {
    "--tli-radius": "initial",
    "--tl-body-column": {
      default: "var(--tl-own-column)",
      [alternate]: "var(--tl-other-column)",
    },
    "--tl-body-end": { default: "var(--tl-own-end)", [alternate]: "var(--tl-other-end)" },
    "--tl-body-start": { default: "var(--tl-own-start)", [alternate]: "var(--tl-other-start)" },
    "--tl-body-text": { default: "var(--tl-own-text)", [alternate]: "var(--tl-other-text)" },
    "--tl-opposite-column": {
      default: "var(--tl-other-column)",
      [alternate]: "var(--tl-own-column)",
    },
    "--tl-opposite-end": { default: "var(--tl-other-end)", [alternate]: "var(--tl-own-end)" },
    "--tl-opposite-start": {
      default: "var(--tl-other-start)",
      [alternate]: "var(--tl-own-start)",
    },
    "--tl-opposite-text": { default: "var(--tl-other-text)", [alternate]: "var(--tl-own-text)" },
    color: tokens["--osechi-color-text"],
    display: "grid",
    gridTemplateColumns: "var(--tl-columns)",
    marginTop: { default: tokens["--osechi-spacing-xl"], "[data-first]": 0 },
    position: "relative",
    "::before": {
      borderInlineStartColor: {
        default: tokens["--osechi-color-border"],
        "[data-line-active]": "var(--tl-color)",
      },
      borderInlineStartStyle: "var(--tli-border-style, solid)",
      borderInlineStartWidth: "var(--tl-line-width)",
      content: '""',
      display: { default: "var(--tli-line, block)", ":last-child": "var(--tli-line, none)" },
      gridColumn: "bullet",
      gridRow: 1,
      justifySelf: "center",
      marginBottom: `calc(${tokens["--osechi-spacing-xl"]} * -1)`,
      pointerEvents: "none",
    },
  },
  itemBullet: {
    alignItems: "center",
    backgroundColor: {
      default: tokens["--osechi-color-body"],
      "[data-with-child]": {
        default: tokens["--osechi-color-border"],
        "[data-active]": "var(--tl-color)",
      },
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      "[data-active]": "var(--tl-color)",
    },
    borderRadius: "var(--tli-radius, var(--tl-radius))",
    borderStyle: "solid",
    borderWidth: "var(--tl-line-width)",
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      "[data-with-child][data-active]": "var(--tl-contrast-color)",
    },
    display: "flex",
    gridColumn: "bullet",
    gridRow: 1,
    height: "var(--tl-bullet-size)",
    justifyContent: "center",
    position: "relative",
    width: "var(--tl-bullet-size)",
  },
  itemBody: {
    gridColumn: "var(--tl-body-column)",
    gridRow: 1,
    paddingInlineEnd: "var(--tl-body-end)",
    paddingInlineStart: "var(--tl-body-start)",
    textAlign: "var(--tl-body-text)",
  },
  itemOpposite: {
    gridColumn: "var(--tl-opposite-column)",
    gridRow: 1,
    paddingInlineEnd: "var(--tl-opposite-end)",
    paddingInlineStart: "var(--tl-opposite-start)",
    textAlign: "var(--tl-opposite-text)",
  },
  itemTitle: {
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: 1,
    marginBottom: `calc(${tokens["--osechi-spacing-xs"]} / 2)`,
  },
  itemContent: {},
});

export type TimelineItemProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The place of the item, from 0. The place it stands in unless given. */
    index?: number;
    /** Whether the item is reached, whatever the `active` of the Timeline says. */
    active?: boolean;
    /** Whether the line under the item takes the colour, whatever the `active` of the Timeline says. */
    lineActive?: boolean;
    /** The heading of the item. It is not written as the `title` attribute. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
    title?: JSX.Element;
    /** Stands in the bullet, such as an icon. */
    bullet?: JSX.Element;
    /** Stands across the line from the item's text, such as its time. One item with it puts the line of every item in the middle, when it stands in the Timeline itself or in one element of it. */
    opposite?: JSX.Element;
    /** Puts the item's text and its `opposite` in each other's place. */
    alternate?: boolean;
    /** The corners of the bullet, over the one of the Timeline: a key of the `radius` scale, a number of pixels or any CSS length. */
    radius?: VariableProp<typeof timelineItemVariables, "tli-radius">;
    /** The colour of the item once it is reached, over the one of the Timeline. */
    color?: OsechiColor;
    /** How the line under the item is drawn. */
    lineVariant?: "solid" | "dashed" | "dotted";
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<TimelineItemProps>(timelineItemVariables)({
  lineVariant: "solid",
});

export function TimelineItem(rawProps: TimelineItemProps) {
  const props = withDefaults(defaults, rawProps);
  const timeline = useTimeline("Timeline.Item");
  const joined = timeline.join();
  const step = () => stepAt(props.index ?? joined.place(), timeline.steps());
  const isActive = () => props.active ?? step().active;
  const lineOf = () => {
    if (timeline.steps().count === undefined) return undefined;
    return step().last ? "none" : "block";
  };
  const title = children(() => props.title);
  const bullet = children(() => props.bullet);
  const opposite = children(() => props.opposite);
  const { root, part } = createParts(timelineItemVariables, styles, props, {
    own: { role: "listitem" },
    keep: [
      "active",
      "alternate",
      "bullet",
      "children",
      "color",
      "index",
      "lineActive",
      "opposite",
      "title",
    ],
    variables: {
      "tli-radius": "radius",
      "tli-border-style": "lineVariant",
      "tli-line": lineOf,
    },
    color: {
      filled: { color: "--tl-color", text: "--tl-contrast-color" },
      autoContrast: timeline.autoContrast,
    },
    mod: () => ({
      active: isActive(),
      alternate: props.alternate,
      first: step().first,
      last: step().last,
      lineActive: props.lineActive ?? step().lineActive,
    }),
    fallback: {
      "aria-current": () => (step().current ? ("step" as const) : undefined),
    },
    carried: timeline.carried({
      root: "item",
      itemBody: "itemBody",
      itemBullet: "itemBullet",
      itemContent: "itemContent",
      itemOpposite: "itemOpposite",
      itemTitle: "itemTitle",
    }),
  });
  const isOppositeFirst = () => (timeline.align() === "left") !== (props.alternate === true);
  const oppositeAt = (first: boolean) =>
    rendersSomething(opposite()) && isOppositeFirst() === first;
  return (
    <div {...root} ref={[untrack(() => props.ref) ?? [], joined.ref]}>
      <Show when={oppositeAt(true)}>
        <div {...part("itemOpposite")} data-opposite="">
          {opposite()}
        </div>
      </Show>
      <div
        {...part("itemBullet")}
        data-with-child={rendersSomething(bullet()) ? "" : undefined}
        data-align={timeline.align()}
        data-active={isActive() ? "" : undefined}
      >
        {bullet()}
      </div>
      <div {...part("itemBody")}>
        <Show when={rendersSomething(title())}>
          <div {...part("itemTitle")}>{title()}</div>
        </Show>
        <div {...part("itemContent")}>{props.children}</div>
      </div>
      <Show when={oppositeAt(false)}>
        <div {...part("itemOpposite")} data-opposite="">
          {opposite()}
        </div>
      </Show>
    </div>
  );
}

TimelineItem.classes = {
  root: stableClass("TimelineItem", "root"),
  itemBody: stableClass("TimelineItem", "itemBody"),
  itemBullet: stableClass("TimelineItem", "itemBullet"),
  itemContent: stableClass("TimelineItem", "itemContent"),
  itemOpposite: stableClass("TimelineItem", "itemOpposite"),
  itemTitle: stableClass("TimelineItem", "itemTitle"),
};
TimelineItem.extend = extend<TimelineItemProps>;
TimelineItem.withProps = withProps(TimelineItem);
