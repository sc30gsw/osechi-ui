import { inOnePress } from "@osechi/core/authoring";
import { createEffect, createMemo, createSignal, untrack } from "solid-js";
import {
  type DateInputEvent,
  dateInputAfter,
  textBeside,
  type TypedText,
} from "#/src/internal-date-input-states.ts";
import { createHeldDates } from "#/src/internal-held-dates.ts";
import type { PickerInputController } from "#/src/internal-picker-input-controller.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import type { DateStringValue, DateValue } from "#/src/types.ts";

type DateInputValueOptions = {
  readonly value?: DateValue;
  readonly defaultValue?: DateValue;
  readonly onChange?: (value: DateStringValue | null) => void;
  readonly withTime?: boolean;
  readonly fixOnBlur: boolean;
};

export function createDateInputValue(
  options: DateInputValueOptions,
  canEmpty: () => boolean,
  controller: () => PickerInputController,
) {
  const held = createHeldDates(
    {
      type: "default",
      get value() {
        return options.value;
      },
      get defaultValue() {
        return options.defaultValue;
      },
      onChange: (value) => options.onChange?.(value as DateStringValue | null),
    },
    toDateTimeString,
  );
  const written = (date: DateStringValue | null) =>
    options.withTime ? toDateTimeString(date) : toDateString(date);
  const dateOf = (dates: ReturnType<typeof held.selected>) =>
    dates.type === "default" ? written(dates.value) : null;
  const value = createMemo(() => dateOf(held.selected()));
  const [typed, setTyped] = createSignal<TypedText | null>((before) =>
    textBeside(before ?? null, value()),
  );
  const take = (event: DateInputEvent) =>
    inOnePress(
      () => {
        const calendar = controller();
        const step = dateInputAfter(dateOf(held.latest()), event, {
          fixOnBlur: options.fixOnBlur,
          canEmpty: canEmpty(),
        });
        if (step.typed !== undefined) setTyped(step.typed);
        if (step.asked !== undefined) held.ask({ type: "default", value: written(step.asked) });
        if (step.asked && event.kind === "type") calendar.setDate(step.asked);
        if (step.opened !== undefined) calendar.setDropdownOpened(step.opened);
      },
      { landsAfterEachStep: () => !held.controlled() },
    );
  const showThePageOf = (date: DateStringValue | null) =>
    untrack(() => {
      if (date !== null && toDateString(date) !== controller().getDate()) {
        controller().setDate(date);
      }
    });
  const valueOfTheApp = createMemo(() => (options.value === undefined ? null : value()));
  createEffect(valueOfTheApp, showThePageOf);
  return { value, typed: () => typed()?.text, take };
}
