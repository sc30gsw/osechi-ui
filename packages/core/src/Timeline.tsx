import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { untrack } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { TimelineContext, type TimelinePart } from "#/src/timeline-context.ts";
import { createTimelinePlaces } from "#/src/timeline-places.ts";
import { timelineVariables } from "#/src/Timeline.variables.ts";
import { TimelineItem } from "#/src/TimelineItem.tsx";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const right = '[data-align="right"]';
const hasOpposite = ":has(> * > [data-opposite], > * > * > [data-opposite])";

const bothSides = "[before] minmax(0, 1fr) [bullet] auto [after] minmax(0, 1fr)";

const styles = stylex.create({
  root: {
    "--tl-bullet-size": "1.25rem",
    "--tl-color": "var(--osechic-shade-filled)",
    "--tl-contrast-color": "var(--osechic-shade-contrast)",
    "--tl-columns": {
      default: "[bullet] auto [after before] minmax(0, 1fr)",
      [right]: "[after before] minmax(0, 1fr) [bullet] auto",
      [hasOpposite]: { default: bothSides, [right]: bothSides },
    },
    "--tl-line-width": "0.25rem",
    "--tl-other-column": { default: "before", [right]: "after" },
    "--tl-other-end": {
      default: "0px",
      [right]: "var(--tl-space)",
      [hasOpposite]: { default: "var(--tl-space)", [right]: "0px" },
    },
    "--tl-other-start": {
      default: "var(--tl-space)",
      [right]: "0px",
      [hasOpposite]: { default: "0px", [right]: "var(--tl-space)" },
    },
    "--tl-other-text": {
      default: "start",
      [right]: "end",
      [hasOpposite]: { default: "end", [right]: "start" },
    },
    "--tl-own-column": { default: "after", [right]: "before" },
    "--tl-own-end": { default: "0px", [right]: "var(--tl-space)" },
    "--tl-own-start": { default: "var(--tl-space)", [right]: "0px" },
    "--tl-own-text": { default: "start", [right]: "end" },
    "--tl-radius": "1000px",
    "--tl-space": {
      default: "calc(var(--tl-bullet-size) / 2 + var(--tl-line-width) * 1.5)",
      [hasOpposite]: "calc(var(--tl-bullet-size) / 2 + var(--tl-line-width) / 2)",
    },
    fontFamily: tokens["--osechi-font-family"],
  },
});

export type TimelineProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The place of the last item that is reached, from 0. The items up to it, and the lines between them, take the colour. None is reached unless given. */
    active?: number;
    /** Counts `active` from the last item, and leaves the order as it is. The server cannot know how many items there are, so they take the colour once the page runs. */
    reverseActive?: boolean;
    /** The side of the line on which the bullets stand: `left` puts the texts after them, and `right` before them. In a page that reads right to left it is the other way round. */
    align?: "left" | "right";
    /** The colour of the reached items, the theme's primary one unless given. */
    color?: OsechiColor;
    /** The theme's `autoContrast` unless given. On, a `bullet` on the colour is the one that meets its contrast; `false` makes it the theme's white. */
    autoContrast?: boolean;
    /** The corners of the bullets: a key of the `radius` scale, a number of pixels or any CSS length. Round unless given. */
    radius?: VariableProp<typeof timelineVariables, "tl-radius">;
    /** The width and the height of the bullets: a number of pixels or any CSS length, 20 pixels unless given. */
    bulletSize?: VariableProp<typeof timelineVariables, "tl-bullet-size">;
    /** The width of the line and of the bullets' borders: a number of pixels or any CSS length, 4 pixels unless given. */
    lineWidth?: VariableProp<typeof timelineVariables, "tl-line-width">;
    /** `Timeline.Item`s, each in the place it stands in among the others, also inside other elements. Nothing else is counted. */
    children?: JSX.Element;
  },
  TimelinePart
>;

const defaults = defaultsOf<TimelineProps>(timelineVariables)({
  active: -1,
  align: "left",
});

const rootVariables = rootVariablesOf(timelineVariables, defaults, {
  variables: {
    "tl-bullet-size": "bulletSize",
    "tl-line-width": "lineWidth",
    "tl-radius": "radius",
  },
  color: { filled: { color: "--tl-color", text: "--tl-contrast-color" }, orPrimary: true },
});

export function Timeline(rawProps: TimelineProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const places = createTimelinePlaces();
  const { root } = createParts(timelineVariables, styles, props, {
    keep: ["active", "align", "autoContrast", "children", "color", "reverseActive"],
    own: { role: "list" },
    ...rootVariables,
    mod: () => ({ align: props.align }),
  });
  const context = {
    align: () => props.align,
    autoContrast: () => props.autoContrast,
    carried: carrierOf("Timeline", props, theme, { passesUnstyled: true }),
    join: places.join,
    steps: () => ({
      active: props.active,
      count: places.count(),
      reverseActive: props.reverseActive,
    }),
  };
  return (
    <div {...root} ref={[untrack(() => props.ref) ?? [], places.listRef]}>
      <TimelineContext value={context}>{props.children}</TimelineContext>
    </div>
  );
}

Timeline.Item = TimelineItem;
Timeline.classes = {
  root: stableClass("Timeline", "root"),
  item: stableClass("Timeline", "item"),
  itemBody: stableClass("Timeline", "itemBody"),
  itemBullet: stableClass("Timeline", "itemBullet"),
  itemContent: stableClass("Timeline", "itemContent"),
  itemOpposite: stableClass("Timeline", "itemOpposite"),
  itemTitle: stableClass("Timeline", "itemTitle"),
};
Timeline.varsResolver = varsResolverOf(timelineVariables, defaults, rootVariables);
Timeline.extend = extend<TimelineProps>;
Timeline.withProps = withProps(Timeline);
