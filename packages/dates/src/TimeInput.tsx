import type { JSX } from "@solidjs/web";
import { InputBase } from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  type InputBaseOwnProps,
  inputFamily,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createSignal, untrack } from "solid-js";
import { nativeTimeLimits, passedTimeLimit } from "#/src/internal-time-limits.ts";

const segment = {
  borderRadius: tokens["--osechi-radius-md"],
  color: { default: null, "[data-error]": tokens["--osechi-color-red-9"] },
  paddingInline: "0.125rem",
};

const focusedSegment = {
  backgroundColor: {
    default: primaryColors["1"],
    "[data-error]": tokens["--osechi-color-red-1"],
  },
  color: { default: primaryColors["9"], "[data-error]": tokens["--osechi-color-red-9"] },
};

const styles = stylex.create({
  root: {},
  input: {
    "::before": {
      color: tokens["--osechi-color-muted"],
      content: {
        default: null,
        "[data-empty]": {
          default: null,
          "@supports (-webkit-touch-callout: none)": "attr(placeholder)",
        },
      },
    },
    "::-webkit-calendar-picker-indicator": { display: "none" },
    "::-webkit-datetime-edit-ampm-field": segment,
    "::-webkit-datetime-edit-ampm-field:focus-within": focusedSegment,
    "::-webkit-datetime-edit-hour-field": segment,
    "::-webkit-datetime-edit-hour-field:focus-within": focusedSegment,
    "::-webkit-datetime-edit-minute-field": segment,
    "::-webkit-datetime-edit-minute-field:focus-within": focusedSegment,
    "::-webkit-datetime-edit-second-field": segment,
    "::-webkit-datetime-edit-second-field:focus-within": focusedSegment,
    "::-webkit-date-and-time-value": { textAlign: "start" },
    "::-webkit-datetime-edit-text": { color: tokens["--osechi-color-muted"] },
  },
});

export type TimeInputProps = ElementProps<
  "input",
  typeof styles,
  InputBaseOwnProps & {
    /** Asks for the seconds too: `step` is then 1 where none is given, and 60 without it. */
    withSeconds?: boolean;
    /** The earliest time, written `HH:mm`, or `HH:mm:ss` with `withSeconds`. An earlier one turns into it when the input loses focus, and `onInput` and `onChange` hear of it. */
    minTime?: string;
    /** The latest time, written `HH:mm`, or `HH:mm:ss` with `withSeconds`. A later one turns into it when the input loses focus, and `onInput` and `onChange` hear of it. */
    maxTime?: string;
    /** Not taken: it is always `time`. */
    type?: never;
    children?: never;
  },
  Exclude<keyof typeof InputBase.classes, "root">
>;

const defaults = defaultsOf<TimeInputProps>("TimeInput", inputFamily)({});

export function TimeInput(rawProps: TimeInputProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("TimeInput", styles, props, {
    keep: ["withSeconds", "minTime", "maxTime", "type", "children"],
    wraps: Object.keys(InputBase.classes),
  });
  const [isLeftEmpty, setLeftEmpty] = createSignal(untrack(() => !props.defaultValue));
  const isEmpty = () => (props.value === undefined ? isLeftEmpty() : !props.value);
  const nativeLimits = () => nativeTimeLimits(props);
  const keepToTheLimits = (input: HTMLInputElement) => {
    const limit = passedTimeLimit(input.value, props);
    if (limit === undefined) return;
    input.value = limit;
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  return (
    <InputBase
      {...root}
      type="time"
      defaultValue={props.value ?? props.defaultValue}
      step={props.step ?? (props.withSeconds ? 1 : 60)}
      min={props.min ?? nativeLimits().min}
      max={props.max ?? nativeLimits().max}
      data-empty={isEmpty() ? "" : undefined}
      renderRoot={(control) => <input {...control} />}
      size={props.size}
      variant={props.variant}
      onInput={(event) => {
        setLeftEmpty(!event.currentTarget.value);
        callHandler(props.onInput, event);
      }}
      onBlur={(event) => {
        callHandler(props.onBlur, event);
        keepToTheLimits(event.currentTarget);
      }}
    />
  );
}

TimeInput.classes = stableClassesLike("TimeInput", InputBase.classes);
TimeInput.extend = extend<TimeInputProps>;
TimeInput.withProps = withProps(TimeInput);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    TimeInput: TimeInputProps;
  }
}
