import { TLA } from "tla";
import {
  canStep,
  isAtBound,
  isWithin,
  numberOnLeaving,
  type StepDirection,
  steppedNumber,
} from "#/packages/core/src/number-steps.ts";
import {
  caretBefore,
  caretRange,
  digitsToShow,
  editedNumber,
  type NumberRules,
  textOf,
  valueOf,
} from "#/packages/core/src/number-text.ts";

type Clamp = "blur" | "strict" | "none";
type Told = "event" | "increment" | "decrement" | "prop" | "none";

const bounds = { min: -2, max: 4 };
const step = 3;
const rules: NumberRules = {
  allowLeadingZeros: true,
  allowNegative: true,
  allowedDecimalSeparators: [".", ","],
  decimalScale: undefined,
  decimalSeparator: ".",
  fixedDecimalScale: false,
  isBigInt: false,
  prefix: "",
  suffix: "",
  thousandSeparator: "",
  thousandsGroupStyle: "none",
};

let owner!: "field" | "takingApp" | "refusingApp";
let clamp!: Clamp;
let digits = "0";
let asked = "0";
let told: Told = "none";
let reached: "min" | "max" | "none" = "none";

const rest = () => {
  told = "none";
  reached = "none";
};

const tell = (next: string, source: Told) => {
  told = source;
  asked = next;
  if (owner !== "refusingApp") digits = next;
};

const changeTo = (text: string) => ({ text, caret: text.length, erasesAhead: false });

const edited = (from: string, text: string) => {
  const { digits: next, caret } = editedNumber(from, changeTo(text), rules);
  const [first, last] = caretRange(next, rules);
  if (caret < first || caret > last) throw new Error("theCaretStaysInTheNumber");
  return next;
};

const edit = (text: string) => {
  const from = digits;
  if (caretBefore(from, changeTo(text), rules) !== from.length) {
    throw new Error("undoPutsTheCaretBackAtTheEnd");
  }
  const next = edited(from, text);
  rest();
  if (next === from || (clamp === "strict" && !isWithin(next, bounds))) return;
  tell(next, "event");
  if (textOf(next, rules).length > from.length && edited(next, from) !== from) {
    throw new Error("whatIsTypedCanBeErased");
  }
};

export const type = (character: "3" | "." | "-") => {
  if (digits.length < 2) edit(digits + character);
};

export const erase = () => {
  if (digits !== "") edit(digits.slice(0, -1));
};

export const stepBy = (direction: StepDirection) => {
  const from = digits;
  const stepped = steppedNumber(from, direction, step, {
    ...bounds,
    startValue: 0,
    isBigInt: false,
  });
  if (stepped === undefined || !canStep(from, false)) throw new Error("everyNumberTakesAStep");
  rest();
  const end = direction === "increment" ? "max" : "min";
  if (stepped.passed !== undefined && stepped.passed !== end) {
    throw new Error("aStepReachesOnlyTheEndItGoesTo");
  }
  if (stepped.passed === end && stepped.value !== bounds[end]) {
    throw new Error("aStepPastAnEndStopsAtIt");
  }
  reached = stepped.passed ?? "none";
  const next = digitsToShow(stepped.value, rules);
  if (stepped.value !== valueOf(from, rules)) tell(next, direction);
};

export const leave = () => {
  const from = digits;
  const how = {
    ...bounds,
    allowLeadingZeros: true,
    clamps: clamp === "blur",
    isBigInt: false,
    trims: true,
  };
  const next = numberOnLeaving(from, how);
  rest();
  if (numberOnLeaving(next, how) !== next) throw new Error("leavingAgainChangesNothing");
  if (clamp === "blur" && !isWithin(next, bounds)) throw new Error("leavingBringsTheNumberInside");
  if (next !== "" && !/^-?\d+(\.|\.\d*[1-9])?$/.test(next))
    throw new Error("leavingWritesANumberInFull");
  if (next !== from) tell(next, "event");
};

export const appWrites = (written: "0" | "5" | "") => {
  if (owner === "field") return;
  const next = digitsToShow(written === "" ? "" : Number(written), rules);
  rest();
  if (next === digits) return;
  told = "prop";
  asked = next;
  digits = next;
};

export const theFieldShowsItsNumberAsItIsHeld = () =>
  digitsToShow(valueOf(digits, rules), rules) === digits;

export const anEndIsToldOnlyAtTheEnd = () =>
  reached === "none" || isAtBound(told === "none" ? digits : asked, reached, bounds);

export const anAppThatRefusesKeepsItsNumber = TLA.always(
  (before: { digits: string }) =>
    owner !== "refusingApp" || told === "prop" || before.digits === digits,
);

export const eachNewNumberIsTold = TLA.always(
  (before: { digits: string }) => before.digits === digits || (told !== "none" && asked === digits),
);

export const aStrictFieldTakesNoNumberOutside = TLA.always(
  (before: { digits: string }) =>
    clamp !== "strict" ||
    told !== "event" ||
    isWithin(asked, bounds) ||
    !isWithin(before.digits, bounds),
);
