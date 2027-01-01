import type { JSX } from "@solidjs/web";
import { InputBase } from "@osechi/core";
import {
  callHandler,
  agentField,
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
import { createMemo } from "solid-js";
import { createEmptyMark } from "#/src/internal-empty-mark.ts";
import { hasOddSeconds, nativeTimeLimits, passedTimeLimit } from "#/src/internal-time-limits.ts";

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
      color: `var(--input-placeholder-color, ${tokens["--osechi-color-muted"]})`,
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
    "::-webkit-datetime-edit-text": {
      color: `var(--input-placeholder-color, ${tokens["--osechi-color-muted"]})`,
    },
  },
});

export type TimeInputProps = ElementProps<
  "input",
  typeof styles,
  InputBaseOwnProps & {
    /** Asks for the seconds too: `step` is then 1 where none is given. Without it `step` is 60, or 1 once the app holds or starts with a time whose seconds are not `00`. */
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
  const { startsEmpty, watch } = createEmptyMark(props);
  const hasHeldSeconds = createMemo<boolean>((hadThem) => {
    const held = props.value ?? props.defaultValue;
    return hadThem === true || (typeof held === "string" && hasOddSeconds(held));
  });
  const countsSeconds = () => props.withSeconds === true || hasHeldSeconds();
  const nativeLimits = () => nativeTimeLimits(props, countsSeconds());
  const keepToTheLimits = (input: HTMLInputElement) => {
    const limit = passedTimeLimit(input.value, props);
    if (limit === undefined) return;
    input.value = limit;
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  return (
    <InputBase
      data-empty={startsEmpty ? "" : undefined}
      {...root}
      type="time"
      defaultValue={props.value ?? props.defaultValue}
      step={props.step ?? (countsSeconds() ? 1 : 60)}
      min={props.min ?? nativeLimits().min}
      max={props.max ?? nativeLimits().max}
      renderRoot={(control) =>
        agentField("input", <input {...control} ref={watch} />, {
          onFilled: keepToTheLimits,
        })
      }
      size={props.size}
      variant={props.variant}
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
