import * as stylex from "@stylexjs/stylex";
import { createHoldRepeatHandlers } from "@osechi/primitives";
import { isServer, type JSX } from "@solidjs/web";
import { runWithOwner, Show, untrack } from "solid-js";
import { GivenSection } from "#/src/given-section.tsx";
import { agentField } from "#/src/agent-fields.ts";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import {
  createNumberField,
  type NumberInputChange,
  type NumberInputHandlers,
  type NumberInputValues,
} from "#/src/create-number-field.ts";
import { giveRef } from "#/src/give-ref.ts";
import { InputBase } from "#/src/InputBase.tsx";
import {
  inputFamily,
  type InputBaseOwnProps,
  type InputControlChildren,
} from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import type { ThousandsGroupStyle } from "#/src/number-format.ts";
import { NumberInputSign } from "#/src/number-input-sign.tsx";
import type { StepDirection } from "#/src/number-steps.ts";
import { largeStepOf, type NumberBound } from "#/src/number-units.ts";
import { numberInputVariables } from "#/src/NumberInput.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const finger = "@media (pointer: coarse)";
const innerRadius = "calc(var(--input-radius) - var(--input-border-width, 0.0625rem))";

const styles = stylex.create({
  root: {
    "--input-text-align": {
      default: null,
      '[data-controls-position="sides"]': "center",
    },
    "--ni-chevron-size": {
      default: "0.875rem",
      '[data-size="xs"]': "0.625rem",
      '[data-size="md"]': "1rem",
      '[data-size="lg"]': "1.125rem",
      '[data-size="xl"]': "1.25rem",
    },
    "--ni-control-color": {
      default: tokens["--osechi-color-text"],
      "[data-error]": tokens["--osechi-color-red-9"],
    },
    "--ni-section-width": {
      default: null,
      ":has([data-direction]:not([data-side]))": "calc(var(--ni-control-width) * 2 + 0.0625rem)",
    },
    "--ni-control-width": {
      default: "1.75rem",
      [finger]: "2.5rem",
      '[data-size="xs"]': { default: "1.5rem", [finger]: "2.5rem" },
      '[data-size="md"]': { default: "2rem", [finger]: "2.5rem" },
      '[data-size="lg"]': { default: "2.25rem", [finger]: "2.5rem" },
      '[data-size="xl"]': "2.5rem",
    },
  },
  input: {
    fontVariantNumeric: "tabular-nums",
  },
  controls: {
    display: "flex",
    height: "calc(100% - 0.125rem)",
    marginInlineEnd: { default: "0.0625rem", '[data-side="start"]': 0 },
    marginInlineStart: { default: "auto", '[data-side="start"]': "0.0625rem" },
    width: { default: null, "[data-side]": "100%" },
  },
  control: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover:not(:disabled)": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default-hover"],
      },
      ":active:not(:disabled)": tokens["--osechi-color-default-hover"],
    },
    borderEndEndRadius: { default: 0, ":last-child:not([data-side=start])": innerRadius },
    borderEndStartRadius: { default: 0, "[data-side=start]": innerRadius },
    borderBlockWidth: 0,
    borderColor: tokens["--osechi-color-separator"],
    borderInlineEndWidth: { default: 0, "[data-side=start]": "0.0625rem" },
    borderInlineStartWidth: { default: "0.0625rem", "[data-side=start]": 0 },
    borderStartEndRadius: { default: 0, ":last-child:not([data-side=start])": innerRadius },
    borderStartStartRadius: { default: 0, "[data-side=start]": innerRadius },
    borderStyle: "solid",
    boxSizing: "border-box",
    color: "var(--ni-control-color)",
    cursor: { default: tokens["--osechi-cursor-type"], ":disabled": "not-allowed" },
    display: "flex",
    height: "100%",
    justifyContent: "center",
    opacity: { default: null, ":disabled": statuses.disabledOpacity },
    padding: 0,
    touchAction: "manipulation",
    transform: { default: null, ":active:not(:disabled)": "scale(0.97)" },
    transitionDuration: "150ms",
    transitionProperty: {
      default: "background-color, transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    width: { default: "var(--ni-control-width)", "[data-side]": "100%" },
  },
});

export type NumberInputProps<T extends NumberBound = NumberBound> = ElementProps<
  "input",
  typeof styles,
  Omit<InputBaseOwnProps, "pointer"> &
    InputControlChildren<"input"> & {
      type?: "text" | "tel" | "password";
      /** The number. A string holds what no number can: `""` for an empty field, `"1."` or `"0.50"` while the user types, and a number too long for JavaScript. While it is given, the app keeps the number and `onChange` asks it for each change. */
      value?: T | string;
      /** The number at the start, when no `value` is given. A reset of the form brings it back. */
      defaultValue?: T | string;
      /** Called with the number after each edit and step, and when leaving the field corrects it or turns its string into a number. An edit gives a string while the text is no finished number, such as `""`, `"-"`, `"1."` or `"0.50"`, and, unless the field holds bigints, when it has 14 characters or more without its decimal separator. */
      onChange?: (value: T | string) => void;
      /** Called when the number changes, with the number, the text and the digits, and with what changed it. */
      onValueChange?: (values: NumberInputValues, change: NumberInputChange) => void;
      /** Whether an edit is taken. The text stays as it was when it returns false. Steps do not ask. */
      isAllowed?: (values: NumberInputValues) => boolean;
      /** The least number. */
      min?: T;
      /** The greatest number. */
      max?: T;
      /** What a press of a control and an arrow key add or take away. */
      step?: T;
      /** The step of PageUp, PageDown and an arrow key with Shift. Ten times `step` unless given. */
      largeStep?: T;
      /** The step of an arrow key with Alt. `step` unless given. */
      smallStep?: T;
      /** The number that the first step in an empty field gives, kept within `min` and `max`. */
      startValue?: T;
      /** When `min` and `max` hold: `blur` corrects the number as the field is left, `strict` refuses an edit past them, and `none` leaves the user's number as it is. Steps never pass them. */
      clampBehavior?: "blur" | "strict" | "none";
      allowDecimal?: boolean;
      allowNegative?: boolean;
      /** Whether zeros can stand before the number while the user types. */
      allowLeadingZeros?: boolean;
      /** Whether leaving the field drops the zeros before the number and after its decimals. */
      trimLeadingZeroesOnBlur?: boolean;
      /** The characters that type a decimal separator: `.` and `,` unless given. */
      allowedDecimalSeparators?: readonly string[];
      /** The most digits after the decimal separator. */
      decimalScale?: number;
      decimalSeparator?: string;
      /** Fills the decimals with zeros up to `decimalScale`, and does nothing without it. */
      fixedDecimalScale?: boolean;
      /** The text before the number, after its minus sign. */
      prefix?: string;
      /** The text after the number. */
      suffix?: string;
      /** The text between groups of digits. `true` writes `,`. */
      thousandSeparator?: string | boolean;
      /** The size of the groups, counted from the decimals: 3 in `thousand`, 3 and then 2 in `lakh`, 4 in `wan`. `none` makes no groups. */
      thousandsGroupStyle?: ThousandsGroupStyle;
      /** Whether a string `value` is plain digits, as `"1234.5"`, and not the formatted text. Found from the string unless given. */
      valueIsNumericString?: boolean;
      hideControls?: boolean;
      /** Where the controls stand: both at the end of the field, or one on each side. */
      controlsPosition?: "right" | "sides";
      /** How long a control is held before it repeats, in milliseconds. It does not repeat without this and `stepHoldInterval`. */
      stepHoldDelay?: number;
      /** The time between the steps of a held control, in milliseconds, or a function of the number of steps so far. */
      stepHoldInterval?: number | ((stepCount: number) => number);
      /** Whether the arrow keys, PageUp and PageDown step the number. */
      withKeyboardEvents?: boolean;
      /** Selects the whole text as the field gets the focus. */
      selectAllOnFocus?: boolean;
      /** Called when a step would go under `min`. */
      onMinReached?: () => void;
      /** Called when a step would go over `max`. */
      onMaxReached?: () => void;
      /** Receives the functions that step the number from outside. */
      handlersRef?: (handlers: NumberInputHandlers) => void;
    },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<NumberInputProps>(
  numberInputVariables,
  inputFamily,
)({
  allowDecimal: true,
  allowLeadingZeros: true,
  allowNegative: true,
  clampBehavior: "blur",
  controlsPosition: "right",
  decimalSeparator: ".",
  fixedDecimalScale: false,
  hideControls: false,
  prefix: "",
  selectAllOnFocus: false,
  size: "sm",
  startValue: 0,
  step: 1,
  suffix: "",
  thousandSeparator: false,
  thousandsGroupStyle: "thousand",
  trimLeadingZeroesOnBlur: true,
  type: "text",
  withKeyboardEvents: true,
});

const stepKeys: Readonly<Record<string, StepDirection>> = {
  ArrowDown: "decrement",
  ArrowUp: "increment",
  PageDown: "decrement",
  PageUp: "increment",
};

const ariaBound = (bound: NumberBound | null | undefined) => {
  const number = Number(bound ?? undefined);
  return Number.isFinite(number) ? number : undefined;
};

const rootVariables = rootVariablesOf(numberInputVariables, defaults, {
  variables: { "ni-chevron-size": () => undefined },
});

export function NumberInput<T extends NumberBound = NumberBound>(rawProps: NumberInputProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const field = createNumberField(props);
  let input: HTMLInputElement | undefined;
  const onSides = () => props.controlsPosition === "sides";
  const { root, part } = createParts(numberInputVariables, styles, props, {
    keep: [
      "allowDecimal",
      "allowLeadingZeros",
      "allowNegative",
      "allowedDecimalSeparators",
      "children",
      "clampBehavior",
      "controlsPosition",
      "decimalScale",
      "decimalSeparator",
      "defaultValue",
      "fixedDecimalScale",
      "handlersRef",
      "hideControls",
      "isAllowed",
      "largeStep",
      "max",
      "min",
      "onChange",
      "onMaxReached",
      "onMinReached",
      "onValueChange",
      "prefix",
      "selectAllOnFocus",
      "smallStep",
      "startValue",
      "step",
      "stepHoldDelay",
      "stepHoldInterval",
      "suffix",
      "thousandSeparator",
      "thousandsGroupStyle",
      "trimLeadingZeroesOnBlur",
      "value",
      "valueIsNumericString",
      "withKeyboardEvents",
    ],
    mod: () => ({ controlsPosition: onSides() ? "sides" : undefined }),
    ...rootVariables,
    wraps: Object.keys(InputBase.classes),
  });
  const givesHandlers = untrack(() => props.handlersRef);
  if (!isServer) {
    runWithOwner(null, () =>
      givesHandlers?.({
        increment: () => field.stepBy("increment"),
        decrement: () => field.stepBy("decrement"),
      }),
    );
  }
  const held = (direction: StepDirection) =>
    createHoldRepeatHandlers<HTMLButtonElement>(() => field.stepBy(direction), {
      delay: () => props.stepHoldDelay,
      interval: (count) => {
        const interval = props.stepHoldInterval;
        return typeof interval === "function" ? interval(count) : interval;
      },
    }).ref;
  const holds = { decrement: held("decrement"), increment: held("increment") };
  const withControls = () => !props.hideControls && !props.readonly && field.canStep();
  const sideOf = (direction: StepDirection) => {
    if (!onSides()) return undefined;
    return direction === "increment" ? "end" : "start";
  };
  const signOf = (direction: StepDirection) => {
    if (onSides()) return direction === "increment" ? "plus" : "minus";
    return direction === "increment" ? "up" : "down";
  };
  const control = (direction: StepDirection) => (
    <button
      {...part("control")}
      {...buttonAttributes({}, "button")}
      ref={holds[direction]}
      tabindex="-1"
      aria-hidden="true"
      data-direction={direction === "increment" ? "up" : "down"}
      data-side={sideOf(direction)}
      disabled={props.disabled || field.isAtBound(direction === "increment" ? "max" : "min")}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse") input?.focus();
      }}
    >
      <NumberInputSign sign={signOf(direction)} unstyled={props.unstyled} />
    </button>
  );
  const spinbutton = <Value,>(value: Value) =>
    props.withAria === false || props.type === "password" ? undefined : value;
  const pressable = () => (props.disabled ? "none" : "all");
  const stepOfTheKey = (event: KeyboardEvent) => {
    if (event.shiftKey || event.key.startsWith("Page")) {
      return props.largeStep ?? largeStepOf(props.step);
    }
    return event.altKey ? props.smallStep : undefined;
  };
  return (
    <InputBase
      {...root}
      value={field.text()}
      size={props.size}
      variant={props.variant}
      leftSection={
        withControls() && onSides() ? (
          <GivenSection
            given={props.leftSection}
            own={
              <div {...part("controls")} data-side="start">
                {control("decrement")}
              </div>
            }
          />
        ) : (
          props.leftSection
        )
      }
      leftSectionPointerEvents={
        props.leftSectionPointerEvents ?? (onSides() ? pressable() : undefined)
      }
      rightSection={
        withControls() ? (
          <GivenSection
            given={props.rightSection}
            own={
              <div {...part("controls")} data-side={onSides() ? "end" : undefined}>
                <Show when={!onSides()}>{control("decrement")}</Show>
                {control("increment")}
              </div>
            }
          />
        ) : (
          props.rightSection
        )
      }
      rightSectionPointerEvents={props.rightSectionPointerEvents ?? pressable()}
      rightSectionWidth={
        props.rightSectionWidth ??
        (onSides() ? "var(--input-height)" : "var(--ni-section-width, var(--input-height))")
      }
      renderRoot={(given) => {
        const native = given as JSX.InputHTMLAttributes<HTMLInputElement>;
        return agentField(
          "input",
          <input
            {...native}
            inputmode={
              native.inputmode ??
              (field.holdsBigInts() || !props.allowDecimal ? "numeric" : "decimal")
            }
            role={native.role ?? spinbutton("spinbutton")}
            aria-valuemax={native["aria-valuemax"] ?? spinbutton(ariaBound(props.max))}
            aria-valuemin={native["aria-valuemin"] ?? spinbutton(ariaBound(props.min))}
            aria-valuenow={native["aria-valuenow"] ?? spinbutton(field.number())}
            aria-valuetext={native["aria-valuetext"] ?? spinbutton(field.text() || undefined)}
          />,
          { onFilled: (element) => field.edit(element) },
        );
      }}
      ref={(element: HTMLInputElement) => {
        input = element;
        field.adopt(element);
        giveRef(props.ref, element);
      }}
      onInput={(event) => {
        callHandler(props.onInput, event);
        if (!event.isComposing) field.edit(event.currentTarget, event);
      }}
      onCompositionEnd={(event) => {
        callHandler(props.onCompositionEnd, event);
        field.edit(event.currentTarget, event);
      }}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        const direction = stepKeys[event.key];
        if (direction === undefined || event.defaultPrevented || event.isComposing) return;
        if (props.readonly || !props.withKeyboardEvents) return;
        event.preventDefault();
        field.stepBy(direction, stepOfTheKey(event));
      }}
      onFocus={(event) => {
        const element = event.currentTarget;
        callHandler(props.onFocus, event);
        if (props.selectAllOnFocus) setTimeout(() => element.select());
      }}
      onBlur={(event) => {
        field.leave(event);
        callHandler(props.onBlur, event);
      }}
    />
  );
}

NumberInput.classes = {
  ...stableClassesLike("NumberInput", InputBase.classes),
  controls: stableClass("NumberInput", "controls"),
  control: stableClass("NumberInput", "control"),
};
NumberInput.varsResolver = varsResolverOf(
  numberInputVariables,
  defaults,
  rootVariables,
  "controls",
);
NumberInput.extend = extend<NumberInputProps>;
NumberInput.withProps = withProps(NumberInput);
