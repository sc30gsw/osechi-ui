import {
  askedAtClose,
  isEmptySelection,
  isSameSelection,
  pickerInputAfter,
  type PickerInputEvent,
} from "#/packages/dates/src/internal-picker-input-states.ts";
import type { SelectedDates } from "#/packages/dates/src/internal-selected-dates.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numbersIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const where = "PickerInput";

const given: Readonly<Record<string, readonly number[][]>> = {
  default: [[0], [1], [2]],
  multiple: [[], [1], [1, 2]],
  range: [
    [0, 0],
    [1, 0],
    [1, 2],
  ],
};

const dateOf = (number: number) => `2026-01-0${number}`;
const dateOrNone = (number: number) => (number === 0 ? null : dateOf(number));
const numberOf = (date: string | null) => (date === null ? 0 : Number(date.slice(-2)));

function datesOf(type: string, numbers: readonly number[]): SelectedDates {
  const [first = 0, second = 0] = numbers;
  if (type === "default") return { type, value: dateOrNone(first) };
  if (type === "multiple") return { type, value: numbers.map(dateOf) };
  if (type === "range") return { type, value: [dateOrNone(first), dateOrNone(second)] };
  throw new Error(`${where}: ${type} is no type of a picker input.`);
}

const numbersOf = (dates: SelectedDates): number[] =>
  dates.type === "default" ? [numberOf(dates.value)] : dates.value.map(numberOf);

export function pickerInputSuccessors(
  vars: Vars,
  { after, atClose } = { after: pickerInputAfter, atClose: askedAtClose },
): Successor[] {
  const type = stringIn(vars.type, where);
  const opened = booleanIn(vars.opened, where);
  const valueHeld = booleanIn(vars.valueHeld, where);
  const openedHeld = booleanIn(vars.openedHeld, where);
  const value = datesOf(type, numbersIn(vars.value, where));
  const draft = datesOf(type, numbersIn(vars.draft, where));
  const rules = {
    isDrafting: booleanIn(vars.drafting, where),
    closeOnChange: booleanIn(vars.closeOnChange, where),
  };

  function settled(isOpen: boolean, dates: SelectedDates, asks: readonly SelectedDates[]): Vars {
    const emptied = opened && !isOpen ? atClose(dates) : undefined;
    const taken = emptied === undefined || valueHeld ? dates : emptied;
    const startsAgain = isOpen !== opened || !isSameSelection(taken, value);
    const asked: TlaValue = [...asks, ...(emptied === undefined ? [] : [emptied])].map(numbersOf);
    return {
      ...vars,
      opened: isOpen,
      value: numbersOf(taken),
      draft: numbersOf(startsAgain ? taken : draft),
      asked,
    };
  }

  function done(label: string, event: PickerInputEvent): Successor {
    const step = after({ value, draft }, event, rules);
    if (step.draft !== undefined) {
      return { label, to: { ...vars, draft: numbersOf(step.draft), asked: [] } };
    }
    const isOpen = openedHeld ? opened : (step.opened ?? opened);
    const dates = step.asked === undefined || valueHeld ? value : step.asked;
    return { label, to: settled(isOpen, dates, step.asked === undefined ? [] : [step.asked]) };
  }

  const isEmpty = isEmptySelection(value);
  const canSubmit = opened && rules.isDrafting && atClose(draft) === undefined;
  return [
    ...(opened
      ? [
          ...given[type].map((numbers, at) =>
            done(`choose_${at + 1}`, { kind: "choose", dates: datesOf(type, numbers) }),
          ),
          done("dismiss", { kind: "dismiss" }),
        ]
      : [done("open", { kind: "open" })]),
    ...(canSubmit ? [done("submit", { kind: "submit" })] : []),
    ...(isEmpty ? [] : [done("clear", { kind: "clear" })]),
    ...(openedHeld ? [{ label: opened ? "hide" : "show", to: settled(!opened, value, []) }] : []),
    ...(valueHeld
      ? given[type].map((numbers, at) => ({
          label: `give_${at + 1}`,
          to: settled(opened, datesOf(type, numbers), []),
        }))
      : []),
  ];
}
