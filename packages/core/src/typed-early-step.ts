import { type PinCells, type PinRules, type PinStep, typedStep } from "#/src/pin-input-states.ts";

export type EarlyText = { readonly text: string; readonly given: string };

export function typedEarlyStep(
  cells: PinCells,
  early: readonly EarlyText[],
  focused: number,
  rules: PinRules,
): PinStep {
  let next = cells;
  let free = 0;
  let focus: number | undefined;
  for (const [index, { text, given }] of early.entries()) {
    if (text === given) continue;
    if (text.length < 2 && index >= free) next = next.with(index, "");
    const added = text.length < 2 ? text : text.replace(given, "");
    for (const character of added) {
      const at = Math.max(free, index);
      const typed = at < cells.length ? typedStep(next, at, character, rules, false)?.cells : next;
      if (typed?.[at] !== character) continue;
      next = typed;
      free = at + 1;
      if (index === focused) focus = Math.min(free, cells.length - 1);
    }
  }
  return {
    ...(next.some((cell, index) => cell !== cells[index]) ? { cells: next } : {}),
    ...(focus !== undefined && rules.manageFocus ? { focus } : {}),
  };
}
