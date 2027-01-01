import { landUserPress } from "@osechi/core/authoring";
import { createEffect, createMemo, createSignal, onFlush, untrack } from "solid-js";
import type { PickerInputController } from "#/src/internal-picker-input-controller.ts";
import type { createHeldDates } from "#/src/internal-held-dates.ts";
import {
  askedAtClose,
  isEmptySelection,
  isSameSelection,
  pickerInputAfter,
  type PickerInputEvent,
  type PickerInputState,
} from "#/src/internal-picker-input-states.ts";
import { inDateOrder, type SelectedDates } from "#/src/internal-selected-dates.ts";
import { asPress } from "#/src/internal-staged-value.ts";

type PickerInputValueOptions = {
  readonly held: ReturnType<typeof createHeldDates>;
  readonly controller: () => PickerInputController;
  readonly isShown: () => boolean;
  readonly isDrafting: () => boolean;
  readonly closeOnChange: () => boolean;
  readonly sortDates: () => boolean;
};

export function createPickerInputValue(options: PickerInputValueOptions) {
  const value = createMemo(() => options.held.selected(), { equals: isSameSelection });
  const isShown = createMemo(() => options.isShown());
  const [draft, setDraft] = createSignal<SelectedDates>(() => {
    isShown();
    return value();
  });
  const ask = (dates: SelectedDates) =>
    asPress(options.held.ask)(options.sortDates() ? inDateOrder(dates) : dates);
  const take = (event: PickerInputEvent) =>
    untrack(() => {
      const state: PickerInputState = { value: options.held.latest(), draft: draft() };
      const step = pickerInputAfter(state, event, {
        isDrafting: options.isDrafting(),
        closeOnChange: options.closeOnChange(),
      });
      if (step.draft !== undefined) setDraft(step.draft);
      if (step.asked !== undefined) {
        ask(step.asked);
        if (!options.held.controlled()) landUserPress();
      }
      if (step.opened !== undefined) asPress(options.controller().setDropdownOpened)(step.opened);
    });
  const emptyAnUnfinishedRange = () => {
    const emptied = untrack(() => askedAtClose(options.held.latest()));
    if (emptied !== undefined) options.held.ask(emptied);
  };
  createEffect(
    createMemo(() => options.controller().isDropdownOpened()),
    (isOpened, before) => {
      if (!isOpened && before) onFlush(emptyAnUnfinishedRange);
    },
  );
  return {
    isDrafting: options.isDrafting,
    canClear: () => !isEmptySelection(value()),
    shown: () => (options.isDrafting() && isShown() ? draft() : value()),
    canSubmit: () => askedAtClose(draft()) === undefined,
    choose: (dates: SelectedDates) => take({ kind: "choose", dates }),
    submit: () => take({ kind: "submit" }),
    clear: () => take({ kind: "clear" }),
  };
}
