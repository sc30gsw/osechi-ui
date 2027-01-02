import type { ComponentProps, JSX } from "@solidjs/web";
import { SimpleGrid, type SimpleGridProps } from "@osechi/core";
import {
  agentRef,
  createConsumerValue,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  sizeMod,
  stableClass,
  type VariableProp,
  withDefaults,
  withProps,
  rootVariablesOf,
  varsResolverOf,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { shrinks, statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { For } from "solid-js";
import { isTimeDisabled } from "#/src/internal-time-limits.ts";
import { isSameTime } from "#/src/internal-time.ts";
import { TimeValue } from "#/src/time-value.tsx";
import { timeGridVariables } from "#/src/TimeGrid.variables.ts";
import type { TimePickerAmPmLabels, TimePickerFormat } from "#/src/types.ts";

const styles = stylex.create({
  root: {
    "--time-grid-fz": tokens["--osechi-font-size-sm"],
    "--time-grid-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})`,
  },
  simpleGrid: {},
  control: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    appearance: "none",
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      ":hover:not(:disabled, [data-disabled])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-body"],
      },
      ":active:not(:disabled, [data-disabled])": tokens["--osechi-color-body"],
      "[data-active]": {
        default: primaryColors["6"],
        ":hover:not(:disabled, [data-disabled])": {
          default: null,
          "@media (hover: hover)": primaryColors["7"],
        },
        ":active:not(:disabled, [data-disabled])": primaryColors["7"],
      },
    },
    borderColor: "transparent",
    borderRadius: "var(--time-grid-radius)",
    borderStyle: "solid",
    borderWidth: "0.0625rem",
    boxShadow: { default: tokens["--osechi-shadow-xs"], "[data-active]": "none" },
    boxSizing: "border-box",
    color: { default: tokens["--osechi-color-text"], "[data-active]": primaryColors.contrast },
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--time-grid-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: 1.5,
    minHeight: {
      default: "calc(1em * 20 / 7)",
      "@media (min-width: 48rem)": "calc(1em * 18 / 7)",
    },
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: "0.25em",
    paddingInline: "1em",
    textAlign: "center",
    touchAction: "manipulation",
    transform: { default: null, ":active:not(:disabled, [data-disabled])": shrinks.to97 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
  },
});

type TimeGridControlProps = Omit<ComponentProps<"button">, "children"> & {
  readonly [Attribute in `data-${string}`]?: string | number | boolean | undefined;
};

export type TimeGridProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The times to choose from, such as `["10:00", "18:30"]`, each one once. */
    data: readonly string[];
    /** The chosen time, `null` for none. Giving it makes the grid controlled: a press then only calls `onChange`. Giving `undefined` again makes it uncontrolled, with the time it had before. */
    value?: string | null;
    /** The time chosen at first while `value` is not given. */
    defaultValue?: string | null;
    /** Called with the time as `data` writes it, or with `null` when `allowDeselect` clears it. */
    onChange?: (value: string | null) => void;
    /** A press on the chosen time clears it. */
    allowDeselect?: boolean;
    /** The 24-hour clock, such as `18:30`, or the 12-hour one, such as `6:30 PM`. */
    format?: TimePickerFormat;
    /** Shows the seconds, and tells two times of one minute apart. */
    withSeconds?: boolean;
    /** What the 12-hour clock writes after the time, `AM` and `PM` unless given. */
    amPmLabels?: TimePickerAmPmLabels;
    /** The props of the `SimpleGrid` that holds the times, `{ cols: 3, spacing: "xs" }` unless given. An object replaces both. */
    simpleGridProps?: SimpleGridProps;
    /** Gives props to the button of a time, over those the grid gives it: an `onClick` replaces the choice of the time, and a `disabled` wins over every limit but keeps the dimmed look. */
    getControlProps?: (time: string) => TimeGridControlProps | undefined;
    /** Corner radius of the buttons: the theme's `defaultRadius`, and the `3xl` radius when the theme has none, unless given. */
    radius?: VariableProp<typeof timeGridVariables, "time-grid-radius">;
    /** Font size of the buttons, `sm` unless given. Their height and padding grow with it. */
    size?: VariableProp<typeof timeGridVariables, "time-grid-fz">;
    /** Disables the times before it. */
    minTime?: string;
    /** Disables the times after it. */
    maxTime?: string;
    /** Disables each time it lists, or each one it gives `true` for. */
    disableTime?: readonly string[] | ((time: string) => boolean);
    /** Disables every time. */
    disabled?: boolean;
    /** Not taken: `data` makes the content. */
    children?: never;
  }
>;

const defaults = defaultsOf<TimeGridProps>(timeGridVariables)({
  format: "24h",
});

const defaultGrid: SimpleGridProps = { cols: 3, spacing: "xs" };

const rootVariables = rootVariablesOf(timeGridVariables, defaults, {
  variables: { "time-grid-fz": "size", "time-grid-radius": "radius" },
});

export function TimeGrid(rawProps: TimeGridProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(timeGridVariables, styles, props, {
    drawnByComponents: ["simpleGrid"],
    keep: [
      "data",
      "value",
      "defaultValue",
      "onChange",
      "allowDeselect",
      "format",
      "withSeconds",
      "amPmLabels",
      "simpleGridProps",
      "getControlProps",
      "size",
      "minTime",
      "maxTime",
      "disableTime",
      "disabled",
      "children",
    ],
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  const [value, setValue] = createConsumerValue<string | null>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: () => null,
    onChange: (time) => props.onChange?.(time),
  });
  const withSeconds = () => Boolean(props.withSeconds);
  const isChosen = (time: string) => isSameTime(time, value() ?? "", withSeconds());
  const isDisabled = (time: string) =>
    isTimeDisabled(time, {
      minTime: props.minTime,
      maxTime: props.maxTime,
      disableTime: props.disableTime,
      disabled: props.disabled,
      withSeconds: withSeconds(),
    });
  const tellAgent = agentRef("times", {
    chosen: () => props.data.find(isChosen) ?? value(),
    times: () => props.data,
  });
  const choose = (time: string) => {
    const chosen = value();
    const next = props.allowDeselect && chosen !== null && isChosen(time) ? null : time;
    if (next !== chosen) setValue(next);
  };
  return (
    <div {...root} ref={tellAgent}>
      <SimpleGrid
        unstyled={props.unstyled}
        {...part("simpleGrid", () => props.simpleGridProps ?? defaultGrid)}
      >
        <For each={props.data}>
          {(time) => (
            <button
              type="button"
              aria-pressed={isChosen(time) ? "true" : "false"}
              data-active={isChosen(time) ? "" : undefined}
              data-disabled={isDisabled(time) ? "" : undefined}
              disabled={isDisabled(time)}
              onClick={() => choose(time)}
              {...part("control", () => props.getControlProps?.(time))}
            >
              <TimeValue
                value={time}
                format={props.format}
                amPmLabels={props.amPmLabels}
                withSeconds={props.withSeconds}
              />
            </button>
          )}
        </For>
      </SimpleGrid>
    </div>
  );
}

TimeGrid.classes = {
  root: stableClass("TimeGrid", "root"),
  simpleGrid: stableClass("TimeGrid", "simpleGrid"),
  control: stableClass("TimeGrid", "control"),
};
TimeGrid.varsResolver = varsResolverOf(timeGridVariables, defaults, rootVariables);
TimeGrid.extend = extend<TimeGridProps>;
TimeGrid.withProps = withProps(TimeGrid);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    TimeGrid: TimeGridProps;
  }
}
