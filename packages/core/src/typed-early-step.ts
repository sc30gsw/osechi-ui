import { type PinCells, type PinRules, type PinStep, typedStep } from "#/src/pin-input-states.ts";

export type EarlyText = { readonly text: string; readonly given: string };

function typedOneByOne(cells: PinCells, from: number, text: string, rules: PinRules) {
  let next = cells;
  let end = from;
  for (const character of text) {
    if (end === cells.length) break;
    const typed = typedStep(next, end, character, rules, false)?.cells;
    if (typed?.[end] !== character) continue;
    next = typed;
    end += 1;
  }
  return { cells: next, end };
}

export function typedEarlyStep(
  cells: PinCells,
  early: readonly EarlyText[],
  focused: number,
  rules: PinRules,
): PinStep {
  const emptied = (row: PinCells, index: number) =>
    typedStep(row, index, "", rules, false)?.cells ?? row;
  let next = cells;
  let free = 0;
  let focus: number | undefined;
  for (const [index, { text, given }] of early.entries()) {
    if (text === given) continue;
    const from = Math.max(free, index);
    const alone = text.length < 2;
    const typed = typedOneByOne(
      alone && from === index ? emptied(next, index) : next,
      from,
      alone ? text : text.replace(given, ""),
      rules,
    );
    next = typed.cells;
    free = typed.end;
    if (index === focused && free > from) focus = Math.min(free, cells.length - 1);
  }
  const changed = next.some((cell, index) => cell !== cells[index]);
  return {
    ...(changed && { cells: next }),
    ...(focus !== undefined && rules.manageFocus && { focus }),
  };
}
