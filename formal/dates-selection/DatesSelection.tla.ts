import {
  type Selection,
  selectionAfter,
  type SelectionEvent,
  type SelectionRules,
} from "#/packages/dates/src/internal-selection.ts";

type Kind = "default" | "multiple" | "range";
type Control = 1 | 3 | 5;
type At = 1 | 2 | 3 | 4;

let type!: Kind;
let value!: [] | [0] | [0, 0];
let hovered: 0 | Control = 0;
let asked: number[][] = [];
let controlled!: boolean;
let allowDeselect!: boolean;
let allowSingle!: boolean;

const given = (kind: Kind): readonly number[][] => {
  if (kind === "default") return [[0], [4], [1]];
  if (kind === "multiple") return [[], [4], [4, 1]];
  return [
    [0, 0],
    [4, 0],
    [1, 5],
    [0, 3],
  ];
};

const isSame = (one: readonly number[], other: readonly number[]) =>
  one.length === other.length && one.every((date, at) => date === other[at]);

if (!isSame(value, given(type)[0])) process.exit();

const dates = ["2026-01-01", "2026-01-15", "2026-02-01", "2026-02-15", "2026-03-01", "2026-03-15"];

const dateOf = (date: number) => dates[date - 1];

const dateOrNone = (date: number) => (date === 0 ? null : dateOf(date));

const numberOf = (date: string | null) => (date === null ? 0 : dates.indexOf(date) + 1);

const selectedOf = (kind: Kind, numbers: readonly number[]): Selection["selected"] => {
  if (kind === "default") return { type: kind, value: dateOrNone(numbers[0]) };
  if (kind === "multiple") return { type: kind, value: numbers.map(dateOf) };
  return { type: kind, value: [dateOrNone(numbers[0]), dateOrNone(numbers[1])] };
};

const numbersOf = (selected: Selection["selected"]) =>
  selected.type === "default" ? [numberOf(selected.value)] : selected.value.map(numberOf);

const rulesNow = (): SelectionRules => ({
  period: "month",
  allowDeselect,
  allowSingleDateInRange: allowSingle,
});

const selectionNow = (): Selection => ({
  selected: selectedOf(type, value),
  hovered: dateOrNone(hovered),
});

const hold = (next: Selection) => {
  type = next.selected.type;
  value = numbersOf(next.selected) as typeof value;
  hovered = numberOf(next.hovered) as typeof hovered;
};

const receive = (kind: Kind, numbers: readonly number[]) => {
  const { selection, requested } = selectionAfter(
    selectionNow(),
    { kind: "receive", selected: selectedOf(kind, numbers) },
    rulesNow(),
  );
  hold(selection);
  if (requested !== undefined || type !== kind || !isSame(value, numbers)) {
    throw new Error("aGivenValueIsHeldAndAsksForNothing");
  }
};

const hear = (event: SelectionEvent) => {
  const before = { type, value };
  const { selection, requested } = selectionAfter(selectionNow(), event, rulesNow());
  hold(selection);
  if (type !== before.type || !isSame(value, before.value)) {
    throw new Error("onlyARequestChangesTheValue");
  }
  asked = [];
  if (requested === undefined) return;
  asked = [numbersOf(requested)];
  if (!controlled) receive(requested.type, asked[0]);
  if (controlled && !isSame(value, before.value)) {
    throw new Error("aControlledValueChangesOnlyFromOutside");
  }
};

const startNow = () => (type === "range" && value[1] === 0 ? (value[0] ?? 0) : 0);

const periodOf = (date: number) => Math.ceil(date / 2);

const isOnePeriod = (one: number, other: number) =>
  one !== 0 && other !== 0 && periodOf(one) === periodOf(other);

const wantedAfter = (date: number): readonly number[] => {
  const held: readonly number[] = value;
  if (type === "default") return allowDeselect && isOnePeriod(held[0], date) ? [0] : [date];
  if (type === "multiple") {
    const others = held.filter((each) => !isOnePeriod(each, date));
    return others.length < held.length ? others : [...held, date];
  }
  const start = startNow();
  if (start === 0) return [date, 0];
  if (isOnePeriod(date, start) && !allowSingle) return [0, 0];
  return date < start ? [date, start] : [start, date];
};

export const pick = (date: Control) => {
  const wanted = wantedAfter(date);
  hear({ kind: "pick", date: dateOf(date) });
  if (asked.length !== 1 || !isSame(asked[0], wanted)) {
    throw new Error("aPickAsksForTheDatesItsTypeAndItsRulesSay");
  }
  if (hovered !== 0) throw new Error("aPickEndsTheHover");
};

const asksForNothing = () => {
  if (asked.length > 0) throw new Error("aHoverAsksForNothing");
};

export const hover = (date: Control) => {
  const wanted = startNow() === 0 ? hovered : date;
  hear({ kind: "hover", date: dateOf(date) });
  asksForNothing();
  if (hovered !== wanted) throw new Error("onlyARangeWithAStartIsHovered");
};

export const leave = () => {
  hear({ kind: "leave" });
  asksForNothing();
  if (hovered !== 0) throw new Error("aPointerThatLeftHoversNothing");
};

const keepsTheHover = (before: number) => {
  if (hovered !== (startNow() === 0 ? 0 : before)) {
    throw new Error("aNewValueKeepsTheHoverOfAStartedRangeAlone");
  }
};

export const give = (at: At) => {
  const numbers = given(type)[at - 1];
  if (!controlled || numbers === undefined) return;
  const before = hovered;
  asked = [];
  receive(type, numbers);
  keepsTheHover(before);
};

export const preset = (at: At) => {
  const numbers = given(type)[at - 1];
  if (numbers === undefined) return;
  const before = hovered;
  hear({ kind: "preset", selected: selectedOf(type, numbers) });
  keepsTheHover(before);
  if (numbers.length === 0 ? asked.length > 0 : !isSame(asked[0] ?? [], numbers)) {
    throw new Error("aPresetAsksForItsDates");
  }
};

const become = (kind: Kind, at: At) => {
  const numbers = given(kind)[at - 1];
  if (type === kind || numbers === undefined) return;
  const before = hovered;
  receive(kind, numbers);
  asked = controlled ? [] : [[...numbers]];
  keepsTheHover(before);
};

export const toDefault = (at: 1 | 2 | 3) => become("default", at);

export const toMultiple = (at: 1 | 2 | 3) => become("multiple", at);

export const toRange = (at: At) => become("range", at);

export const everyValueFitsItsType = () =>
  type === "multiple" || value.length === (type === "default" ? 1 : 2);

export const onlyARangeWithAStartAndNoEndHasAHover = () => startNow() !== 0 || hovered === 0;

export const anAskedRangeIsInOrder = () =>
  type !== "range" || asked.length === 0 || asked[0][1] === 0 || asked[0][0] <= asked[0][1];

export const anAskedRangeInOnePeriodIsAllowed = () =>
  type !== "range" || asked.length === 0 || allowSingle || !isOnePeriod(asked[0][0], asked[0][1]);

export const aPeriodIsAskedForOnce = () =>
  type !== "multiple" ||
  asked.length === 0 ||
  new Set(asked[0].map(periodOf)).size === asked[0].length;

export const anUncontrolledPickerTakesWhatItAsksFor = () =>
  controlled || asked.length === 0 || isSame(value, asked[0]);
