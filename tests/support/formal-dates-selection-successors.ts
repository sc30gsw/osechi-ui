import {
  type Selection,
  selectionAfter,
  type SelectionEvent,
} from "#/packages/dates/src/internal-selection.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numberIn,
  numbersIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const where = "DatesSelection";
const controls = [1, 3, 5] as const;
const noRequest: TlaValue = [];

const given: Readonly<Record<string, readonly number[][]>> = {
  default: [[0], [4], [1]],
  multiple: [[], [4], [4, 1]],
  range: [
    [0, 0],
    [4, 0],
    [1, 5],
    [0, 3],
  ],
};

const typeChanges = { toDefault: "default", toMultiple: "multiple", toRange: "range" } as const;

function dateOf(number: number): string {
  const month = Math.ceil(number / 2);
  return `2026-0${month}-${number % 2 === 1 ? "01" : "15"}`;
}

function numberOf(date: string | null): number {
  if (date === null) return 0;
  const [, month, day] = date.split("-").map(Number);
  return month * 2 - (day === 1 ? 1 : 0);
}

const dateOrNone = (number: number) => (number === 0 ? null : dateOf(number));

function selectedOf(type: string, numbers: readonly number[]): Selection["selected"] {
  const [first = 0, second = 0] = numbers;
  if (type === "default") return { type, value: dateOrNone(first) };
  if (type === "multiple") return { type, value: numbers.map(dateOf) };
  if (type === "range") return { type, value: [dateOrNone(first), dateOrNone(second)] };
  throw new Error(`${where}: ${type} is no type of a picker.`);
}

function numbersOf(selected: Selection["selected"]): number[] {
  return selected.type === "default" ? [numberOf(selected.value)] : selected.value.map(numberOf);
}

export function datesSelectionSuccessors(vars: Vars, step = selectionAfter): Successor[] {
  const type = stringIn(vars.type, where);
  const controlled = booleanIn(vars.controlled, where);
  const rules = {
    period: "month",
    allowDeselect: booleanIn(vars.allowDeselect, where),
    allowSingleDateInRange: booleanIn(vars.allowSingle, where),
  } as const;
  const hovered = numberIn(vars.hovered, where);
  const selection: Selection = {
    selected: selectedOf(type, numbersIn(vars.value, where)),
    hovered: dateOrNone(hovered),
  };

  const varsOf = (next: Selection, asked: TlaValue): Vars => ({
    ...vars,
    type: next.selected.type,
    value: numbersOf(next.selected),
    hovered: numberOf(next.hovered),
    asked,
  });
  const received = (from: Selection, selected: Selection["selected"]) =>
    step(from, { kind: "receive", selected }, rules).selection;
  const taken = (label: string, event: SelectionEvent): Successor => {
    const { selection: next, requested } = step(selection, event, rules);
    if (requested === undefined) return { label, to: varsOf(next, noRequest) };
    return {
      label,
      to: varsOf(controlled ? next : received(next, requested), [numbersOf(requested)]),
    };
  };

  return [
    ...controls.map((control) => taken(`pick_${control}`, { kind: "pick", date: dateOf(control) })),
    ...controls.map((control) =>
      taken(`hover_${control}`, { kind: "hover", date: dateOf(control) }),
    ),
    taken("leave", { kind: "leave" }),
    ...given[type].flatMap((numbers, at) => {
      const selected = selectedOf(type, numbers);
      return [
        taken(`preset_${at + 1}`, { kind: "preset", selected }),
        ...(controlled
          ? [{ label: `give_${at + 1}`, to: varsOf(received(selection, selected), noRequest) }]
          : []),
      ];
    }),
    ...Object.entries(typeChanges)
      .filter(([, kind]) => kind !== type)
      .flatMap(([label, kind]) =>
        given[kind].map((numbers, at) => ({
          label: `${label}_${at + 1}`,
          to: varsOf(
            received(selection, selectedOf(kind, numbers)),
            controlled ? noRequest : [numbers],
          ),
        })),
      ),
  ];
}
