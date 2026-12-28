import { createEffect, createMemo, isHydrating, latest, onSettled, untrack } from "solid-js";
import { undoEarlyPress } from "#/src/undo-early-press.ts";

export function createHeldChecked(
  held: () => boolean | undefined,
  isReadOnly: () => boolean | undefined,
  afterShown?: () => void,
) {
  let input: HTMLInputElement | undefined;
  const checked = createMemo(held, { equals: false });
  const show = (next: boolean | undefined) => {
    if (input !== undefined && next !== undefined) input.checked = next;
    afterShown?.();
  };
  createEffect(checked, show);
  const hydrates = isHydrating();
  onSettled(() => {
    if (!hydrates || !isReadOnly() || untrack(checked) !== undefined || input === undefined) return;
    undoEarlyPress(input);
    afterShown?.();
  });
  return {
    ref: (element: HTMLInputElement) => {
      input = element;
    },
    showAfterTheEvent: () => {
      setTimeout(() => show(untrack(() => latest(checked))));
    },
  };
}
