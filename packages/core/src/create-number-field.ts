import { afterFormReset } from "#/src/after-form-reset.ts";
import { createEffect, createMemo, onCleanup, untrack } from "solid-js";
import { textPutBack } from "#/src/create-held-text.ts";
import { floatOf, plainDigits } from "#/src/number-digits.ts";
import { separatorOf, type ThousandsGroupStyle } from "#/src/number-format.ts";
import {
  canStep,
  isAtBound,
  isWithin,
  numberOnLeaving,
  type StepDirection,
  steppedNumber,
} from "#/src/number-steps.ts";
import {
  caretBefore,
  caretRange,
  digitsToShow,
  editedNumber,
  type NumberRules,
  type NumberValue,
  textOf,
  valueOf,
} from "#/src/number-text.ts";
import { isBigInt, type NumberBound } from "#/src/number-units.ts";
import { newestOf } from "#/src/newest-of.ts";
import { createShownValue } from "#/src/shown-value.ts";

/**
 * The number of a `NumberInput`, as a number, as its text and as digits.
 *
 * @public
 */
export type NumberInputValues = {
  /** The number, or `undefined` while the field holds none. */
  readonly floatValue: number | undefined;
  /** The text of the field, with its prefix, suffix and separators. */
  readonly formattedValue: string;
  /** The digits alone, with `.` as the decimal separator. */
  readonly value: string;
};

/**
 * What changed the number of a `NumberInput`.
 *
 * @public
 */
export type NumberInputChange = {
  /** What changed the number: `event` for the user's edit or the correction as the field is left, `increment` or `decrement` for a step, and `prop` for a change from the app's props or a reset of the form. */
  readonly source: "event" | "increment" | "decrement" | "prop";
  /** The event of the user's edit, or the one that left the field. */
  readonly event?: Event;
};

/**
 * The functions that `handlersRef` of a `NumberInput` receives.
 *
 * @public
 */
export type NumberInputHandlers = {
  /** Adds one step, as a press of the control does. */
  readonly increment: () => void;
  /** Takes one step away, as a press of the control does. */
  readonly decrement: () => void;
};

export type NumberFieldProps = {
  readonly value?: NumberValue | null;
  readonly defaultValue?: NumberValue | null;
  readonly onChange?: (value: never) => void;
  readonly onValueChange?: (values: NumberInputValues, change: NumberInputChange) => void;
  readonly isAllowed?: (values: NumberInputValues) => boolean;
  readonly onMinReached?: () => void;
  readonly onMaxReached?: () => void;
  readonly min?: NumberBound;
  readonly max?: NumberBound;
  readonly step: NumberBound;
  readonly startValue: NumberBound;
  readonly clampBehavior: "blur" | "strict" | "none";
  readonly allowDecimal: boolean;
  readonly allowLeadingZeros: boolean;
  readonly allowNegative: boolean;
  readonly allowedDecimalSeparators?: readonly string[];
  readonly decimalScale?: number;
  readonly decimalSeparator: string;
  readonly fixedDecimalScale: boolean;
  readonly prefix: string;
  readonly suffix: string;
  readonly thousandSeparator: string | boolean;
  readonly thousandsGroupStyle: ThousandsGroupStyle;
  readonly trimLeadingZeroesOnBlur: boolean;
  readonly valueIsNumericString?: boolean;
};

const pointsAndCommas = [".", ","] as const;
const leastSafeNumber = Number.MIN_SAFE_INTEGER;

export function createNumberField(props: NumberFieldProps) {
  let input: HTMLInputElement | undefined;
  let onScreen: string | undefined;
  let told: string | undefined;
  let refused: { readonly text: string; readonly kept: NumberValue } | undefined;
  let askedInThisTick: NumberValue | undefined;
  const gone = new AbortController();
  onCleanup(() => gone.abort());
  const [value, setValue, controlled] = createShownValue<NumberValue>({
    value: () => props.value ?? (props.value === null ? "" : undefined),
    defaultValue: () => props.defaultValue ?? undefined,
    finalValue: "",
    onChange: (next) => props.onChange?.(next as never),
  });
  const holdsBigInts = createMemo<boolean>((before) => {
    const current = value();
    if (typeof current !== "string") return isBigInt(current);
    return before ?? [props.defaultValue, props.min, props.max, props.step].some(isBigInt);
  });
  const rules = createMemo((): NumberRules => ({
    allowNegative: props.allowNegative,
    allowLeadingZeros: props.allowLeadingZeros,
    allowedDecimalSeparators: props.allowedDecimalSeparators ?? pointsAndCommas,
    decimalScale: holdsBigInts() || !props.allowDecimal ? 0 : (props.decimalScale ?? undefined),
    decimalSeparator: props.decimalSeparator,
    fixedDecimalScale: props.fixedDecimalScale,
    isBigInt: holdsBigInts(),
    prefix: props.prefix,
    suffix: props.suffix,
    thousandSeparator: separatorOf(props.thousandSeparator),
    thousandsGroupStyle: props.thousandsGroupStyle,
  }));
  const digitsUnder = (current: NumberValue | undefined, layout: NumberRules) =>
    digitsToShow(current, layout, props.valueIsNumericString ?? (current === told || undefined));
  const digits = createMemo(() => digitsUnder(value(), rules()));
  const unroundedDigits = () =>
    digitsUnder(
      newestOf(value, () => ""),
      { ...rules(), decimalScale: holdsBigInts() ? 0 : undefined, fixedDecimalScale: false },
    );
  const bounds = () => ({ min: props.min, max: props.max });
  const newestDigits = () => newestOf(digits, () => onScreen ?? "") ?? onScreen ?? "";
  const valuesOf = (next: string): NumberInputValues => ({
    floatValue: floatOf(next),
    formattedValue: textOf(next, untrack(rules)),
    value: next,
  });
  const isTaken = (next: string) =>
    (props.isAllowed?.(valuesOf(next)) ?? true) &&
    (props.clampBehavior !== "strict" || isWithin(next, bounds()));
  const show = (field: HTMLInputElement, next: string, caret: number) => {
    const text = textOf(next, untrack(rules));
    if (field.value !== text) field.value = text;
    if (field.matches(":focus")) field.setSelectionRange(caret, caret);
    onScreen = next;
  };
  const tell = (next: string, asked: NumberValue, change: NumberInputChange) => {
    const isNews = next !== told;
    told = next;
    askedInThisTick = asked;
    setValue(asked);
    queueMicrotask(() => {
      askedInThisTick = undefined;
      told = untrack(newestDigits);
    });
    if (isNews) props.onValueChange?.(valuesOf(next), change);
  };

  const edit = (field: HTMLInputElement, event?: Event) => {
    const from = onScreen ?? untrack(newestDigits);
    const now = untrack(rules);
    const made = {
      text: field.value,
      caret: field.selectionEnd ?? field.value.length,
      erasesAhead:
        event !== undefined && "inputType" in event && String(event.inputType).endsWith("Forward"),
    };
    const next = editedNumber(from, made, now);
    refused = event && { text: made.text, kept: untrack(value) };
    queueMicrotask(() => {
      refused = undefined;
    });
    if (next.digits !== from && !untrack(() => isTaken(next.digits))) {
      show(field, from, caretBefore(from, made, now));
      return;
    }
    show(field, next.digits, next.caret);
    if (next.digits !== from) {
      refused = undefined;
      tell(next.digits, valueOf(next.digits, now), { source: "event", event });
    }
  };

  const leave = (event: Event) => {
    const kept = untrack(() => newestOf(value, () => ""));
    const from = untrack(typeof kept === "string" ? unroundedDigits : newestDigits);
    const next = untrack(() =>
      numberOnLeaving(from, {
        ...bounds(),
        allowLeadingZeros: props.allowLeadingZeros,
        clamps: props.clampBehavior === "blur",
        isBigInt: holdsBigInts(),
        trims: props.trimLeadingZeroesOnBlur && typeof kept === "string",
      }),
    );
    if (next === from && typeof kept !== "string") return;
    const asked = valueOf(next, untrack(rules), Infinity);
    if (Object.is(asked, kept)) return;
    tell(digitsToShow(asked, untrack(rules), true), asked, { source: "event", event });
  };

  const stepBy = (direction: StepDirection, by?: NumberBound) => {
    const current = askedInThisTick ?? untrack(() => newestOf(value, () => ""));
    const now = untrack(rules);
    const least = props.allowNegative ? (now.isBigInt ? undefined : leastSafeNumber) : 0;
    const stepped = steppedNumber(
      typeof current === "number" || typeof current === "bigint"
        ? plainDigits(current)
        : askedInThisTick === undefined
          ? untrack(newestDigits)
          : (told ?? ""),
      direction,
      by ?? props.step,
      {
        isBigInt: now.isBigInt,
        max: props.max,
        min: props.min ?? least,
        startValue: props.startValue,
      },
    );
    if (stepped === undefined) return;
    if (stepped.passed === "max") props.onMaxReached?.();
    if (stepped.passed === "min") props.onMinReached?.();
    if (Object.is(stepped.value, current)) return;
    tell(digitsToShow(stepped.value, now), stepped.value, { source: direction });
    queueMicrotask(() => {
      if (input?.matches(":focus") !== true) return;
      const [, last] = caretRange(untrack(newestDigits), untrack(rules));
      input.setSelectionRange(last, last);
    });
  };

  const keepTheCaretInside = () => {
    const field = input;
    if (field?.matches(":focus") !== true || field.selectionStart !== field.selectionEnd) return;
    const at = field.selectionStart ?? 0;
    const [first, last] = caretRange(onScreen ?? "", untrack(rules));
    const inside = Math.min(Math.max(at, first), last);
    if (inside !== at) field.setSelectionRange(inside, inside);
  };

  afterFormReset(
    () => input,
    () => input?.form,
    () => {
      if (input === undefined) return;
      if (!untrack(controlled)) setValue(untrack(() => props.defaultValue) ?? "");
      show(input, untrack(newestDigits), 0);
    },
  );

  createEffect(
    () => props.value,
    (current) => {
      if (refused === undefined || current !== refused.text) return;
      const { kept } = refused;
      refused = undefined;
      props.onChange?.(kept as never);
    },
  );

  createEffect(digits, (next) => {
    const isNews = told !== undefined && told !== next;
    onScreen = next;
    told = next;
    if (isNews) untrack(() => props.onValueChange?.(valuesOf(next), { source: "prop" }));
  });

  return {
    adopt: (element: HTMLInputElement) => {
      input = element;
      const { signal } = gone;
      element.addEventListener(
        textPutBack,
        () => {
          onScreen = untrack(newestDigits);
          told = onScreen;
        },
        { signal },
      );
      document.addEventListener("selectionchange", keepTheCaretInside, { signal });
    },
    text: () => textOf(digits(), rules()),
    number: () => floatOf(digits()),
    holdsBigInts,
    canStep: () => canStep(digits(), holdsBigInts()),
    isAtBound: (end: "min" | "max") => isAtBound(digits(), end, bounds()),
    edit,
    leave,
    stepBy,
  };
}
