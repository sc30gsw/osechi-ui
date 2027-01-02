import { createSignal } from "solid-js";
import type { OperatorChoice } from "#/src/internal-operator-choice.ts";

type Typed = number | string;

type Draft = { readonly column: string; readonly text: string; readonly filteredBy: unknown };

const isTyped = (held: unknown): held is Typed =>
  typeof held === "number" || typeof held === "string";

export function createTypedNumber(choice: OperatorChoice) {
  const [draft, setDraft] = createSignal<Draft>();
  const hold = (text: string | undefined, filteredBy: unknown) =>
    setDraft(
      text === undefined ? undefined : { column: choice.filter.column.id, text, filteredBy },
    );
  const isCurrent = ({ column, filteredBy }: Draft) =>
    column === choice.filter.column.id && Object.is(filteredBy, choice.value);
  const filterBy = (value: number | undefined, text?: string) => {
    hold(text, value);
    choice.setValue(value);
  };
  return {
    get value(): Typed {
      const typed = draft();
      const held = choice.value;
      if (typed !== undefined && isCurrent(typed)) return typed.text;
      return isTyped(held) ? held : "";
    },
    edit: (typed: Typed) => {
      if (typeof typed !== "string") filterBy(typed);
      else if (typed === "") filterBy(undefined);
      else if (Number.isNaN(Number(typed))) hold(typed, choice.value);
      else filterBy(Number(typed), typed);
    },
  };
}
