import {
  askedAtClose,
  isEmptySelection,
  isSameSelection,
  pickerInputAfter,
  type PickerInputEvent,
} from "#/packages/dates/src/internal-picker-input-states.ts";
import type { SelectedDates } from "#/packages/dates/src/internal-selected-dates.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type TlaValue, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "PickerInput";

const names = ["none", "first", "last"] as const;
const [day, later] = ["2026-01-01", "2026-01-02"];

const given: Readonly<Record<string, Readonly<Record<(typeof names)[number], SelectedDates>>>> = {
  default: {
    none: { type: "default", value: null },
    first: { type: "default", value: day },
    last: { type: "default", value: later },
  },
  multiple: {
    none: { type: "multiple", value: [] },
    first: { type: "multiple", value: [day] },
    last: { type: "multiple", value: [day, later] },
  },
  range: {
    none: { type: "range", value: [null, null] },
    first: { type: "range", value: [day, null] },
    last: { type: "range", value: [day, later] },
  },
};

function nameOf(dates: SelectedDates): string {
  const name = names.find((each) => isSameSelection(given[dates.type][each], dates));
  if (name === undefined) throw new Error(`${where}: ${JSON.stringify(dates)} has no name.`);
  return name;
}

function datesOf(type: string, named: TlaValue): SelectedDates {
  const name = names.find((each) => each === named);
  if (name === undefined) throw new Error(`${where}: ${JSON.stringify(named)} names no dates.`);
  return given[type][name];
}

export function pickerInputSuccessors(
  vars: Vars,
  { after, atClose } = { after: pickerInputAfter, atClose: askedAtClose },
): Successor[] {
  const type = stringIn(vars.type, where);
  const opened = booleanIn(vars.opened, where);
  const valueHeld = booleanIn(vars.valueHeld, where);
  const openedHeld = booleanIn(vars.openedHeld, where);
  const value = datesOf(type, vars.value);
  const draft = datesOf(type, vars.draft);
  const rules = {
    isDrafting: booleanIn(vars.drafting, where),
    closeOnChange: booleanIn(vars.closeOnChange, where),
  };

  function settled(isOpen: boolean, dates: SelectedDates, ask?: SelectedDates): Vars {
    const emptied = opened && !isOpen ? atClose(dates) : undefined;
    const taken = emptied === undefined || valueHeld ? dates : emptied;
    const startsAgain = isOpen !== opened || !isSameSelection(taken, value);
    return {
      ...vars,
      opened: isOpen,
      value: nameOf(taken),
      draft: nameOf(startsAgain ? taken : draft),
      asked: ask === undefined ? "nothing" : nameOf(ask),
      asksToEmpty: emptied !== undefined,
    };
  }

  function done(label: string, event: PickerInputEvent): Successor {
    const step = after({ value, draft }, event, rules);
    if (step.draft !== undefined) {
      return {
        label,
        to: { ...vars, draft: nameOf(step.draft), asked: "nothing", asksToEmpty: false },
      };
    }
    const isOpen = openedHeld ? opened : (step.opened ?? opened);
    const dates = step.asked === undefined || valueHeld ? value : step.asked;
    return { label, to: settled(isOpen, dates, step.asked) };
  }

  const isEmpty = isEmptySelection(value);
  const submitted = after({ value, draft }, { kind: "submit" }, rules);
  const canSubmit = opened && rules.isDrafting && submitted.opened !== undefined;
  return [
    ...(opened
      ? [
          ...names.map((name) =>
            done(`choose("${name}")`, { kind: "choose", dates: datesOf(type, name) }),
          ),
          done("dismiss", { kind: "dismiss" }),
        ]
      : [done("open", { kind: "open" })]),
    ...(canSubmit ? [done("submit", { kind: "submit" })] : []),
    ...(isEmpty ? [] : [done("clear", { kind: "clear" })]),
    ...(openedHeld ? [{ label: opened ? "hide" : "show", to: settled(!opened, value) }] : []),
    ...(valueHeld
      ? names.map((name) => ({
          label: `give("${name}")`,
          to: settled(opened, datesOf(type, name)),
        }))
      : []),
  ];
}
