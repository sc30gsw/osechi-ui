import * as stylex from "@stylexjs/stylex";
import { createMemo, For, Show, untrack } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { createSegmentedControl } from "#/src/create-segmented-control.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import {
  type SegmentedControlItem,
  type SegmentedControlValue,
  segmentOf,
} from "#/src/segmented-control-item.ts";
import { createPanelDuration, writtenDuration } from "#/src/panel-duration.ts";
import { SegmentedControlSegment } from "#/src/segmented-control-segment.tsx";
import { segmentedControlVariables } from "#/src/SegmentedControl.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

type SegmentedControlSize = "xs" | "sm" | "md" | "lg" | "xl";

const inARow = ':is([data-orientation="horizontal"] > *)';
const innerPadding = "0.25rem";
const finger = "@media (pointer: coarse)";
const vertical = '[data-orientation="vertical"]';
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";
const isWhollyDisabled = ":not(:has(> * > :enabled))";
const isDisabled = ":has(> :disabled)";
const isIdle = ":not([data-active], :has(> :disabled), :has(> [data-read-only]))";
const innerRadius = `max(calc(var(--sc-radius) - ${innerPadding}), calc(var(--sc-radius) / 4))`;
const fluid = "cubic-bezier(0.32, 0.72, 0, 1)";

const styles = stylex.create({
  root: {
    "--sc-font-size": {
      default: tokens["--osechi-font-size-sm"],
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="md"]': tokens["--osechi-font-size-md"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    "--sc-line-height": {
      default: tokens["--osechi-line-height-sm"],
      '[data-size="xs"]': tokens["--osechi-line-height-xs"],
      '[data-size="md"]': tokens["--osechi-line-height-md"],
      '[data-size="lg"]': tokens["--osechi-line-height-lg"],
      '[data-size="xl"]': tokens["--osechi-line-height-xl"],
    },
    "--sc-mark": { default: "block", "[data-initialized]": "none" },
    "--sc-one-disabled": { default: statuses.disabledOpacity, [isWhollyDisabled]: 1 },
    "--sc-padding": {
      default: "0.375rem 1rem",
      '[data-size="xs"]': "0.25rem 0.75rem",
      '[data-size="md"]': "0.5rem 1.25rem",
      '[data-size="lg"]': "0.5rem 1.5rem",
      '[data-size="xl"]': "0.625rem 1.75rem",
    },
    "--sc-radius": "var(--osechi-radius-default, 1.75rem)",
    "--sc-shadow": tokens["--osechi-shadow-xs"],
    "--sc-transition-duration": tokens["--osechi-duration-normal"],
    "--sc-transition-timing-function": fluid,
    backgroundColor: tokens["--osechi-color-fill"],
    borderRadius: "var(--sc-radius)",
    boxSizing: "border-box",
    display: { default: "inline-flex", "[data-full-width]": "flex", [vertical]: "flex" },
    flexDirection: { default: "row", [vertical]: "column" },
    fontFamily: tokens["--osechi-font-family"],
    maxWidth: "100%",
    opacity: { default: null, [isWhollyDisabled]: statuses.disabledOpacity },
    overflowX: "auto",
    overflowY: "hidden",
    padding: innerPadding,
    position: "relative",
    scrollPadding: innerPadding,
    scrollbarWidth: "none",
    touchAction: "manipulation",
    width: { default: "auto", [vertical]: { default: "max-content", "[data-full-width]": "auto" } },
  },
  indicator: {
    backgroundColor: `var(--sc-color, ${tokens["--osechi-color-segment"]})`,
    borderColor: "transparent",
    borderRadius: innerRadius,
    borderStyle: "solid",
    borderWidth: { default: 0, [forcedColors]: "0.125rem" },
    boxShadow: "var(--sc-shadow)",
    boxSizing: "border-box",
    left: 0,
    pointerEvents: "none",
    position: "absolute",
    top: 0,
    transitionDuration: "var(--sc-transition-duration)",
    transitionProperty: { default: "transform, width, height", [reducedMotion]: "none" },
    transitionTimingFunction: "var(--sc-transition-timing-function)",
    zIndex: 0,
  },
  control: {
    "--sc-cursor": {
      default: tokens["--osechi-cursor-type"],
      ":has(> [data-read-only])": "default",
      [isDisabled]: "not-allowed",
    },
    "--sc-outline": { default: "none", ":has(> :focus-visible)": "solid" },
    "--sc-separator": { default: 0, "[data-separated]": 1 },
    "--sc-text-opacity": {
      default: 1,
      [isDisabled]: "var(--sc-one-disabled)",
      [isIdle]: {
        default: null,
        ":active": 0.7,
        ":hover": { default: null, "@media (hover: hover)": 0.7 },
      },
    },
    flexBasis: { default: "0%", [vertical]: "auto" },
    flexGrow: 1,
    flexShrink: 0,
    position: "relative",
    zIndex: 1,
    "::before": {
      backgroundColor: `color-mix(in oklab, ${tokens["--osechi-color-muted"]} 25%, transparent)`,
      content: '""',
      height: { default: "50%", [vertical]: "0.0625rem" },
      insetBlockStart: { default: "25%", [vertical]: 0 },
      insetInlineStart: { default: 0, [vertical]: "5%" },
      opacity: "var(--sc-separator)",
      pointerEvents: "none",
      position: "absolute",
      transitionDuration: tokens["--osechi-duration-fast"],
      transitionProperty: { default: "opacity", [reducedMotion]: "none" },
      width: { default: "0.0625rem", [vertical]: "90%" },
    },
    "::after": {
      backgroundColor: `var(--sc-color, ${tokens["--osechi-color-segment"]})`,
      borderRadius: innerRadius,
      boxShadow: "var(--sc-shadow)",
      content: { default: null, "[data-active]": '""' },
      display: "var(--sc-mark)",
      inset: 0,
      pointerEvents: "none",
      position: "absolute",
      zIndex: -1,
    },
  },
  input: {
    height: {
      default: "100%",
      [inARow]: { default: null, [finger]: `calc(100% + 2 * ${innerPadding})` },
    },
    insetBlockStart: {
      default: 0,
      [inARow]: { default: null, [finger]: `calc(-1 * ${innerPadding})` },
    },
    insetInlineStart: 0,
    margin: 0,
    opacity: 0,
    position: "absolute",
    width: "100%",
  },
  label: {
    WebkitTapHighlightColor: "transparent",
    borderRadius: innerRadius,
    boxSizing: "border-box",
    color: {
      default: `var(--sc-label-color, ${tokens["--osechi-color-segment-foreground"]})`,
      ":not([data-active])": tokens["--osechi-color-muted"],
    },
    cursor: "var(--sc-cursor)",
    display: "block",
    fontSize: "var(--sc-font-size)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: "var(--sc-line-height)",
    opacity: "var(--sc-text-opacity)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.flush,
    outlineStyle: "var(--sc-outline)",
    outlineWidth: focusRing.width,
    overflow: "hidden",
    padding: "var(--sc-padding)",
    position: "relative",
    textAlign: "center",
    textOverflow: "ellipsis",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "color, opacity", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    whiteSpace: "nowrap",
  },
  innerLabel: {
    alignItems: "center",
    columnGap: "0.3em",
    display: { default: null, ":has(> *)": "flex" },
    justifyContent: "center",
    position: "relative",
  },
});

export type SegmentedControlProps<Value extends SegmentedControlValue = string> = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** The segments, in order: a value alone, which is its own label, or a value with its label. With none, nothing renders. No two may have the same value as text. */
    data: readonly (Value | SegmentedControlItem<Value>)[];
    /** The value of the chosen segment. While it is given, the app keeps it and `onChange` asks for each change. */
    value?: Value;
    /** The value chosen at the start when no `value` is given, the one of the first segment that is not disabled unless given. A reset of the form brings it back. */
    defaultValue?: Value;
    /** Called with the value a press or an arrow key asks for, of the type it has in `data`. */
    onChange?: (value: Value) => void;
    /** Keeps the user from changing the value, and the form from sending it. */
    disabled?: boolean;
    /** Keeps the value as it is, while the segments still take focus and the form still sends it. */
    readOnly?: boolean;
    /** The name the form sends the value in, and what makes the radios one group. Made by the library unless given. */
    name?: string;
    /** Fills the width of what is around it. */
    fullWidth?: boolean;
    orientation?: "horizontal" | "vertical";
    /** The padding of a segment and the size of its text. */
    size?: SegmentedControlSize;
    /** The corners of the whole. Those of a segment follow it. */
    radius?: VariableProp<typeof segmentedControlVariables, "sc-radius">;
    /** The colour behind the chosen segment, which then has no shadow. */
    color?: OsechiColor;
    /** Whether the text of the chosen segment takes black or white, whichever reads better on `color`. The theme's `autoContrast` unless given. */
    autoContrast?: boolean;
    /** How long the mark takes to slide to another segment, in milliseconds. It jumps at `0`, and under `prefers-reduced-motion: reduce`. */
    transitionDuration?: number;
    /** The easing of that slide, as `transition-timing-function`. */
    transitionTimingFunction?: string;
    /** Draws a line between two segments of which neither is chosen. */
    withItemsBorders?: boolean;
  }
>;

const defaults = defaultsOf<SegmentedControlProps>(segmentedControlVariables)({
  orientation: "horizontal",
  size: "sm",
  withItemsBorders: true,
});

const rootVariables = rootVariablesOf(segmentedControlVariables, defaults, {
  variables: {
    "sc-radius": "radius",
    "sc-shadow": ({ color }: Pick<SegmentedControlProps, "color">) =>
      color === undefined ? undefined : "none",
    "sc-transition-duration": ({
      transitionDuration,
    }: Pick<SegmentedControlProps, "transitionDuration">) => writtenDuration(transitionDuration),
    "sc-transition-timing-function": "transitionTimingFunction",
  },
  color: { filled: { color: "--sc-color", text: "--sc-label-color" } },
});

export function SegmentedControl<Value extends SegmentedControlValue = string>(
  rawProps: SegmentedControlProps<Value>,
) {
  const props = withDefaults(defaults, rawProps);
  const items = createMemo(() => props.data.map(segmentOf));
  const control = createSegmentedControl(props, items);
  const duration = createPanelDuration();
  const { root, part } = createParts(segmentedControlVariables, styles, props, {
    keep: [
      "autoContrast",
      "children",
      "color",
      "data",
      "defaultValue",
      "disabled",
      "fullWidth",
      "name",
      "onChange",
      "orientation",
      "radius",
      "readOnly",
      "ref",
      "size",
      "transitionDuration",
      "transitionTimingFunction",
      "value",
      "withItemsBorders",
    ],
    variables: {
      ...rootVariables.variables,
      "sc-transition-duration": ({ transitionDuration }) => duration(transitionDuration),
    },
    mod: () => [
      sizeMod(props.size),
      {
        disabled: props.disabled,
        fullWidth: props.fullWidth,
        initialized: control.indicator.isPlaced(),
        orientation: props.orientation,
        withItemsBorders: props.withItemsBorders,
      },
    ],
    color: rootVariables.color,
  });
  const indicator = part("indicator", () => ({ style: control.indicator.style() }));
  const isSeparated = (index: number) => {
    const [before, here] = [items()[index - 1], items()[index]];
    if (!props.withItemsBorders || before === undefined || here === undefined) return false;
    return !control.isChosen(before.value) && !control.isChosen(here.value);
  };
  const FormReset = () => {
    control.followTheForm();
    return undefined;
  };
  return (
    <Show when={items().length > 0}>
      <div
        {...root}
        role={props.role ?? "radiogroup"}
        aria-disabled={props["aria-disabled"] ?? (props.disabled ? "true" : undefined)}
        aria-readonly={props["aria-readonly"] ?? (props.readOnly ? "true" : undefined)}
        ref={[untrack(() => props.ref) ?? [], control.adopt]}
      >
        <FormReset />
        <span {...indicator} ref={control.indicator.ref} />
        <For each={items()} keyed={({ value }) => value}>
          {(item, index) => (
            <SegmentedControlSegment
              item={item()}
              control={control}
              part={part}
              disabled={props.disabled === true || item().disabled === true}
              readOnly={props.readOnly}
              orientation={props.orientation}
              separated={isSeparated(index())}
            />
          )}
        </For>
      </div>
    </Show>
  );
}

SegmentedControl.classes = {
  root: stableClass("SegmentedControl", "root"),
  indicator: stableClass("SegmentedControl", "indicator"),
  control: stableClass("SegmentedControl", "control"),
  input: stableClass("SegmentedControl", "input"),
  label: stableClass("SegmentedControl", "label"),
  innerLabel: stableClass("SegmentedControl", "innerLabel"),
};
SegmentedControl.varsResolver = varsResolverOf(segmentedControlVariables, defaults, rootVariables);
SegmentedControl.extend = extend<SegmentedControlProps>;
SegmentedControl.withProps = withProps(SegmentedControl);
