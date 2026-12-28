import type { DateStringValue } from "#/src/types.ts";

type HeldDate = DateStringValue | null;

export type TypedText = {
  readonly text: string;
  /** The value the text stands beside: the date it names, or the value from before when it names none. */
  readonly beside: HeldDate;
};

export type DateInputEvent =
  | { readonly kind: "open" | "dismiss" | "blur" | "clear" }
  | { readonly kind: "choose"; readonly date: HeldDate }
  | { readonly kind: "type"; readonly text: string; readonly date: HeldDate };

type DateInputRules = {
  readonly fixOnBlur: boolean;
  readonly canEmpty: boolean;
};

type DateInputStep = {
  readonly opened?: boolean;
  readonly asked?: HeldDate;
  readonly typed?: TypedText | null;
};

export function dateInputAfter(
  value: HeldDate,
  event: DateInputEvent,
  rules: DateInputRules,
): DateInputStep {
  switch (event.kind) {
    case "open":
      return { opened: true };
    case "dismiss":
      return { opened: false };
    case "blur":
      return rules.fixOnBlur ? { opened: false, typed: null } : { opened: false };
    case "clear":
      return { opened: false, asked: null, typed: null };
    case "choose":
      return { opened: false, asked: event.date, typed: null };
    case "type": {
      const { text, date } = event;
      const isEmptied = rules.canEmpty && text.trim() === "";
      return date === null && !isEmptied
        ? { opened: true, typed: { text, beside: value } }
        : { opened: true, asked: date, typed: { text, beside: date } };
    }
  }
}

export function textBeside(typed: TypedText | null, value: HeldDate): TypedText | null {
  return typed?.beside === value ? typed : null;
}
