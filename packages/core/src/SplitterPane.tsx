import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createUniqueId, omit } from "solid-js";
import { givenUnder } from "#/src/part-attributes.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { PlacedInSplitter } from "#/src/placed-in-splitter.tsx";
import { useSplitter } from "#/src/splitter-context.ts";
import type { SplitterPaneSize } from "#/src/splitter-types.ts";
import { stableClass } from "#/src/stable-class.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    fontFamily: tokens["--osechi-font-family"],
    overflow: "auto",
  },
});

export type SplitterPaneProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The first size: a number or a `%` is a share of the room the fixed panes leave, and a `px` or `rem` length stays as it is when the splitter is resized. */
    defaultSize: SplitterPaneSize;
    /** The smallest size a resize leaves the pane, 0 unless given. */
    min?: SplitterPaneSize;
    /** The largest size a resize gives the pane, no limit unless given. */
    max?: SplitterPaneSize;
    /** Lets the pane collapse to 0: by a drag or an arrow key that takes it under `collapseThreshold`, by Enter on a handle beside it, or by a command of `splitterRef`. */
    collapsible?: boolean;
    /** The size under which a resize collapses the pane, its `min` unless given. */
    collapseThreshold?: SplitterPaneSize;
  }
>;

const defaults = defaultsOf<SplitterPaneProps>("SplitterPane")({});

function placedStyle(sizing: JSX.CSSProperties, given: SplitterPaneProps): JSX.CSSProperties {
  const { "min-width": minWidth, "min-height": minHeight, ...flex } = sizing;
  return {
    ...(given.miw === undefined ? { "min-width": minWidth } : {}),
    ...(given.mih === undefined ? { "min-height": minHeight } : {}),
    ...(given.flex === undefined ? flex : {}),
  };
}

function withoutPadding(style: JSX.CSSProperties | string = {}): JSX.CSSProperties | string {
  if (typeof style === "string") return `${style};padding:0`;
  return { ...omit(style, (key) => String(key).startsWith("padding")), padding: 0 };
}

export function SplitterPane(rawProps: SplitterPaneProps) {
  const props = withDefaults(defaults, rawProps);
  const { carried, placeOf, splitter } = useSplitter("Splitter.Pane");
  const generatedId = createUniqueId();
  const place = () => placeOf(generatedId);
  const isCollapsed = () => splitter().collapsed()[place()] === true;
  const { root } = createParts("SplitterPane", styles, props, {
    carried: carried({ root: "pane" }),
    keep: ["collapseThreshold", "collapsible", "defaultSize", "max", "min"],
    keptStyle: () => placedStyle(splitter().getPaneStyle(place()), props),
  });
  const given = (name: string) =>
    textId(givenUnder(props, name) ?? givenUnder(props.attributes?.root, name));
  const isInert = () => props.inert ?? givenUnder(props.attributes?.root, "inert") ?? isEmpty();
  const style = () => (isCollapsed() ? withoutPadding(root.style) : root.style);
  const id = () => given("id") ?? generatedId;
  const isEmpty = () => Number.parseFloat(String(splitter().sizes()[place()])) === 0;
  return (
    <PlacedInSplitter
      placeKey={generatedId}
      id={id()}
      label={given("aria-label")}
      panel={{
        defaultSize: props.defaultSize,
        min: props.min,
        max: props.max,
        collapsible: props.collapsible,
        collapseThreshold: props.collapseThreshold,
      }}
    >
      <div
        {...root}
        id={id()}
        style={style()}
        inert={Boolean(isInert())}
        data-collapsed={isCollapsed() ? "" : undefined}
      />
    </PlacedInSplitter>
  );
}

SplitterPane.classes = { root: stableClass("SplitterPane", "root") };
SplitterPane.extend = extend<SplitterPaneProps>;
SplitterPane.withProps = withProps(SplitterPane);
