import { type TimePickerAmPmLabels } from "#/src/types.ts";

export type SpinRange = { min: number; max: number };

type SteppedRange = SpinRange & { step: number };

type TypingOptions = SpinRange & {
  typingMax?: number;
  allowTemporaryZero?: boolean;
  disableAutoAdvance?: boolean;
  maxDigits?: number;
};

type TypedValue = { value: number; isComplete: boolean };

function within(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function typedNumber(digits: string, max: number): number {
  return Array.from(digits, Number).reduce((typed, digit) => {
    const next = typed * 10 + digit;
    return next > max ? digit : next;
  }, 0);
}

function noDigitCanFollow(value: number, max: number): boolean {
  return Number.isFinite(max) && value > Number(max.toFixed(0).charAt(0));
}

function typingMaxOf(options: TypingOptions): number {
  return options.typingMax ?? options.max;
}

export function typedSpinValue(text: string, options: TypingOptions): TypedValue | null {
  const digits = text.replaceAll(/\D/g, "");
  if (digits === "") return null;
  const max = typingMaxOf(options);
  const typed = typedNumber(digits, max);
  const isTemporaryZero = options.allowTemporaryZero === true && typed === 0 && options.min > 0;
  const value = isTemporaryZero ? 0 : within(typed, options.min, max);
  const hasEveryDigit = digits.length >= (options.maxDigits || Infinity);
  const isLastDigit = noDigitCanFollow(value, max) || text.startsWith("00");
  return { value, isComplete: hasEveryDigit || (!options.disableAutoAdvance && isLastDigit) };
}

function lastStep(range: SteppedRange): number {
  return Number.isFinite(range.max) ? range.max + 1 - range.step : range.max;
}

export function steppedSpinValue(
  value: number | null,
  direction: 1 | -1,
  range: SteppedRange,
): number {
  const last = lastStep(range);
  if (value !== null) return within(value + direction * range.step, range.min, last);
  return direction === -1 && Number.isFinite(range.max) ? last : range.min;
}

export type FieldStep<Value> = { readonly value?: Value; readonly moves?: "next" | "previous" };

export type FieldKey = Readonly<
  Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "metaKey" | "altKey" | "isComposing">
>;

function isShortcut(key: FieldKey): boolean {
  return key.ctrlKey || key.metaKey || key.altKey || key.isComposing;
}

function eraseStep<Value>(value: Value | null): FieldStep<Value | null> {
  return value === null ? { moves: "previous" } : { value: null };
}

function isEraser(key: FieldKey): boolean {
  return key.key === "Backspace" || key.key === "Delete";
}

type SpinField = { value: number | null; isAllSelected: boolean; separator?: string };

function spinValueAt(key: string, value: number | null, range: SteppedRange): number | undefined {
  if (key === "Home") return range.min;
  if (key === "End") return Number.isFinite(range.max) ? range.max : undefined;
  if (key === "ArrowUp") return steppedSpinValue(value, 1, range);
  return key === "ArrowDown" ? steppedSpinValue(value, -1, range) : undefined;
}

export function spinKeyStep(
  key: FieldKey,
  field: SpinField,
  range: SteppedRange,
): FieldStep<number | null> | undefined {
  if (isEraser(key)) return eraseStep(field.value);
  if (isShortcut(key)) return undefined;
  const isPastTheField = field.value !== null && !field.isAllSelected;
  if (key.key === field.separator) return isPastTheField ? { moves: "next" } : {};
  if (key.key === "0" && field.value === 0 && isPastTheField) return { moves: "next" };
  if (key.key === "ArrowRight") return { moves: "next" };
  if (key.key === "ArrowLeft") return { moves: "previous" };
  const value = spinValueAt(key.key, field.value, range);
  return value === undefined ? undefined : { value };
}

export function dayPeriodKeyStep(
  key: FieldKey,
  value: string | null,
  labels: TimePickerAmPmLabels,
): FieldStep<string | null> | undefined {
  if (isEraser(key)) return eraseStep(value);
  if (isShortcut(key)) return undefined;
  if (key.key === "ArrowLeft") return { moves: "previous" };
  if (key.key === "ArrowUp" || key.key === "ArrowDown") {
    return { value: value === labels.am ? labels.pm : labels.am };
  }
  if (key.key === "Home" || key.code === "KeyA") return { value: labels.am };
  return key.key === "End" || key.code === "KeyP" ? { value: labels.pm } : undefined;
}

export function spinValues(range: SteppedRange): number[] {
  if (!(range.step > 0)) return [range.min];
  const count = Math.floor((range.max - range.min) / range.step) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, at) => range.min + at * range.step);
}
