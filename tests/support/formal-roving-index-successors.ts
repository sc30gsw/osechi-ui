import {
  firstEnabled,
  moveOf,
  settledIndex,
  targetOf,
} from "#/packages/primitives/src/internal-roving-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, numbersIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "RovingIndex";
const none = -1;
const most = 4;
const places = [0, 1, 2, 3] as const;

type Kernel = {
  moveOf: typeof moveOf;
  settledIndex: typeof settledIndex;
  targetOf: typeof targetOf;
};

const kernel: Kernel = { moveOf, settledIndex, targetOf };

const listPresses = {
  next: { key: "ArrowRight", ctrlKey: false },
  previous: { key: "ArrowLeft", ctrlKey: false },
  first: { key: "Home", ctrlKey: false },
  last: { key: "End", ctrlKey: false },
} as const;

const gridPresses = {
  nextInRow: { key: "ArrowRight", ctrlKey: false },
  previousInRow: { key: "ArrowLeft", ctrlKey: false },
  below: { key: "ArrowDown", ctrlKey: false },
  above: { key: "ArrowUp", ctrlKey: false },
  firstInRow: { key: "Home", ctrlKey: false },
  lastInRow: { key: "End", ctrlKey: false },
  first: { key: "Home", ctrlKey: true },
  last: { key: "End", ctrlKey: true },
} as const;

function itemsOf(total: number, disabled: readonly number[]) {
  return { total, isDisabled: (index: number) => disabled.includes(index) };
}

export function rovingIndexStart(vars: Vars): number {
  const items = itemsOf(numberIn(vars.total, where), numbersIn(vars.disabled, where));
  return firstEnabled(items);
}

export function rovingIndexSuccessors(vars: Vars, code: Kernel = kernel): Successor[] {
  const group = stringIn(vars.group, where);
  const total = numberIn(vars.total, where);
  const disabled = numbersIn(vars.disabled, where);
  const active = numberIn(vars.active, where);
  const focus = numberIn(vars.focus, where);
  const layout = {
    orientation: "horizontal",
    direction: "ltr",
    loop: group === "loops",
    columns: group === "grid" ? 2 : 0,
  } as const;
  const items = itemsOf(total, disabled);
  const step = (label: string, changed: Vars): Successor => ({
    label,
    to: { ...vars, asked: none, ...changed },
  });
  const ask = (index: number): Vars =>
    index === active ? {} : { asked: index, active: code.settledIndex(index, items) };

  const press = ([name, pressed]: [string, { key: string; ctrlKey: boolean }]): Successor => {
    const move = code.moveOf(pressed, layout);
    const target = move === undefined ? focus : code.targetOf(move, focus, items, layout);
    return step(`press_${name}`, target === focus ? {} : { ...ask(target), focus: target });
  };
  const onPage = places.filter((place) => place < total);
  const acts = [
    ...(focus === none
      ? []
      : Object.entries(group === "grid" ? gridPresses : listPresses).map(press)),
    ...onPage
      .filter((place) => place !== focus)
      .map((place) => step(`focusOn_${place}`, { focus: place })),
    ...onPage.map((place) => step(`click_${place}`, { ...ask(place), focus: place })),
  ];
  if (!booleanIn(vars.changes, where)) return acts;
  return [
    ...acts,
    ...Array.from({ length: most + 1 }, (_, count) => count)
      .filter((count) => count !== total)
      .map((count) =>
        step(`setTotal_${count}`, {
          total: count,
          active: code.settledIndex(active, itemsOf(count, disabled)),
          focus: focus >= count ? none : focus,
        }),
      ),
    ...places.map((place) => {
      const next = disabled.includes(place)
        ? disabled.filter((kept) => kept !== place)
        : [...disabled, place].toSorted((left, right) => left - right);
      return step(`switch_${place}`, {
        disabled: next,
        active: code.settledIndex(active, itemsOf(total, next)),
      });
    }),
  ];
}
