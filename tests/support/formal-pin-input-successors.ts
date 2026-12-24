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
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "PinInput";

const rules: PinRules = {
  type: /^a+$/,
  manageFocus: true,
  readOnly: false,
  digitKeysOnly: false,
};

const textIn = (row: unknown): PinCells =>
  (row as string[]).map((cell) => (cell === "none" ? "" : cell));

const rowOf = (cells: PinCells) => cells.map((cell) => cell || "none");

const pressed = (key: string) => ({ key, ctrlKey: false, metaKey: false });

type Asked = { readonly name: string; readonly step: PinStep | undefined; readonly typed?: string };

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
  const settled =
    pinText(cells) === pinText(shows) && cells.every((cell, at) => cell === shows[at]);
  const leave = { label: "leave", to: { ...vars, page: "left", focus: 0, completed: false } };
  const writes = holds
    ? [0, 2, 3]
        .map((filled) => ({ filled, next: pinCells(3, "a".repeat(filled)) }))
        .filter(({ next }) => pinText(next) !== pinText(cells))
        .map(({ filled, next }) => ({
          label: `write_${filled}`,
          to: { ...vars, cells: rowOf(next), shows: rowOf(next), completed: false },
        }))
    : [];
  if (!settled) {
    return [
      ...writes,
      { label: "settle", to: { ...vars, shows: vars.cells, completed: false } },
      leave,
    ];
  }
  const moved = (place: number) => ({ ...vars, focus: place, completed: false });
  const presses = [1, 2, 3]
    .filter((place) => place !== focus)
    .map((place) => ({ label: `press_${place}`, to: moved(place) }));
  const always = [...writes, ...presses, { label: "resetTheForm", to: moved(focus) }, leave];
  if (focus === 0) return always;
  const at = focus - 1;
  const typing = (text: string) => typedStep(cells, at, text, rules, false);
  const keyed = (key: string) => keyStep(cells, at, pressed(key), rules);
  const empty = cells[at] === "";
  const asked: readonly Asked[] = [
    empty
      ? { name: "type", step: typing("a"), typed: "a" }
      : { name: "typeAgain", step: keyed("a") },
    { name: "mistype", step: typing("x"), typed: "x" },
    { name: "delete", step: keyed("Delete") },
    { name: empty ? "backOver" : "backspace", step: keyed("Backspace") },
    { name: "right", step: keyed("ArrowRight") },
    { name: "left", step: keyed("ArrowLeft") },
    { name: "pasteTwo", step: pasteStep(cells, "a a", rules) },
    { name: "pasteAll", step: pasteStep(cells, "aaaa", rules) },
  ];
  const answered = asked.flatMap(({ name, step, typed }): Successor[] => {
    if (step === undefined) return [];
    const place = step.focus === undefined ? focus : step.focus + 1;
    const next = step.cells;
    if (next === undefined) return [{ label: name, to: moved(place) }];
    return (holds ? [true, false] : [true]).map((taken) => {
      const kept = holds ? pinCells(3, pinText(next)) : next;
      const now = taken ? kept : cells;
      const written = !holds || (taken && pinText(now) !== pinText(cells));
      const typedOver = cells.map((cell, index) =>
        index === at && typed !== undefined ? typed : cell,
      );
      return {
        label: `${name}_${taken ? "taken" : "refused"}`,
        to: {
          ...vars,
          cells: rowOf(now),
          shows: rowOf(written ? now : typedOver),
          focus: place,
          completed: completesNow(announced, cells, next),
          announced: isFilled(next),
        },
      };
    });
  });
  return [...always, ...answered, { label: "blur", to: moved(0) }];
}
