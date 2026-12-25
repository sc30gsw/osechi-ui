type SpinRange = { min: number; max: number };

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
