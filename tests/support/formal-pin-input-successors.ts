import {
  completes,
  isFilled,
  keyStep,
  pasteStep,
  type PinCells,
  pinCells,
  type PinRules,
  type PinStep,
  pinText,
  typedStep,
} from "#/packages/core/src/pin-input-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { writtenCodes } from "#/tests/support/formal-pin-input-codes.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "PinInput";

const rules: PinRules = {
  type: /^[ab]+$/,
  manageFocus: true,
  readOnly: false,
  digitKeysOnly: false,
};

const textIn = (row: unknown): PinCells =>
  (row as string[]).map((cell) => (cell === "none" ? "" : cell));

const rowOf = (cells: PinCells) => cells.map((cell) => cell || "none");

const pressed = (key: string) => ({ key, ctrlKey: false, metaKey: false });

type Asked = {
  readonly name: string;
  readonly step: PinStep | undefined;
  readonly shown: PinCells;
};

export function pinInputSuccessors(
  vars: Vars,
  completesNow: typeof completes = completes,
): Successor[] {
  if (stringIn(vars.page, where) === "left") return [];
  const holds = stringIn(vars.app, where) === "holds";
  const cells = textIn(vars.cells);
  const shows = textIn(vars.shows);
  const focus = numberIn(vars.focus, where);
  const announced = booleanIn(vars.announced, where);
  const settled = cells.every((cell, at) => cell === shows[at]);
  const turned = (place: number, shown: PinCells) => ({
    ...vars,
    focus: place,
    shows: rowOf(shown),
    completed: false,
  });
  const writes = holds
    ? Object.entries(writtenCodes)
        .map(([name, code]) => ({ name, next: pinCells(3, code) }))
        .filter(({ next }) => next.some((cell, at) => cell !== cells[at]))
        .map(({ name, next }) => ({
          label: `write_${name}`,
          to: { ...vars, cells: rowOf(next), shows: rowOf(next), completed: false },
        }))
    : [];
  const always: Successor[] = [
    ...writes,
    { label: "leave", to: { ...vars, page: "left", focus: 0, completed: false } },
    ...(settled
      ? [
          ...[1, 2, 3]
            .filter((place) => place !== focus)
            .map((place) => ({ label: `press_${place}`, to: turned(place, cells) })),
          { label: "resetTheForm", to: turned(focus, cells) },
        ]
      : [{ label: "settle", to: { ...vars, shows: vars.cells, completed: false } }]),
  ];
  if (focus === 0) return always;
  const at = focus - 1;
  const cell = cells[at];
  const typed = (name: string, text: string): Asked => ({
    name,
    step: typedStep(cells, at, text, rules, false),
    shown: cells.with(at, text),
  });
  const keyed = (name: string, key: string): Asked => ({
    name,
    step: keyStep(cells, at, pressed(key), rules),
    shown: cells,
  });
  const pasted = (name: string, text: string): Asked => ({
    name,
    step: pasteStep(cells, text, rules),
    shown: cells,
  });
  const asked: readonly Asked[] = [
    ...["a", "b"]
      .filter((character) => character !== cell)
      .flatMap((character) => [
        typed(`type_${character}`, character),
        ...(cell === "" ? [] : [typed(`add_${character}`, `${cell}${character}`)]),
      ]),
    typed("mistype", "x"),
    ...(cell === "" ? [] : [keyed("typeAgain", cell), typed("addWrong", `${cell}x`)]),
    keyed("delete", "Delete"),
    keyed(cell === "" ? "backOver" : "backspace", "Backspace"),
    keyed("right", "ArrowRight"),
    keyed("left", "ArrowLeft"),
    ...(settled ? [pasted("pasteTwo", "a b"), pasted("pasteAll", "abab")] : []),
  ];
  const answered = asked.flatMap(({ name, step, shown }): Successor[] => {
    if (step === undefined) return [];
    const place = step.focus === undefined ? focus : step.focus + 1;
    const next = step.cells;
    if (next === undefined) return [{ label: name, to: turned(place, shown) }];
    return (holds ? [true, false] : [true]).map((taken) => {
      const kept = holds ? pinCells(3, pinText(next)) : next;
      const now = taken ? kept : cells;
      const written = !holds || now.some((each, index) => each !== cells[index]);
      return {
        label: `${name}_${taken ? "taken" : "refused"}`,
        to: {
          ...vars,
          cells: rowOf(now),
          shows: rowOf(written ? now : shown),
          focus: place,
          completed: completesNow(announced, cells, next),
          announced: isFilled(next),
        },
      };
    });
  });
  const blurs = settled ? [{ label: "blur", to: turned(0, cells) }] : [];
  return [...always, ...answered, ...blurs];
}
