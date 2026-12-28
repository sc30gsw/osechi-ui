import {
  type DateInputEvent,
  dateInputAfter,
  textBeside,
  type TypedText,
} from "#/packages/dates/src/internal-date-input-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "DateInput";
const texts = ["", "January 1, 2026", "January 2, 2026", "no date"] as const;
const nothing = texts.length;
const dates = [null, "2026-01-01", "2026-01-02"] as const;

const dateOf = (number: number) => dates[number] ?? null;
const numberOf = (date: string | null) => dates.findIndex((each) => each === date);

const typedIn = (vars: Vars): TypedText | null => {
  const typed = numberIn(vars.typed, where);
  return typed === nothing
    ? null
    : { text: texts[typed], beside: dateOf(numberIn(vars.beside, where)) };
};

const written = (typed: TypedText | null, value: string | null) => ({
  value: numberOf(value),
  typed: typed === null ? nothing : texts.findIndex((text) => text === typed.text),
  beside: numberOf(typed === null ? value : typed.beside),
});

export function dateInputSuccessors(
  vars: Vars,
  { after, beside } = { after: dateInputAfter, beside: textBeside },
): Successor[] {
  const opened = booleanIn(vars.opened, where);
  const openedHeld = booleanIn(vars.openedHeld, where);
  const valueHeld = booleanIn(vars.valueHeld, where);
  const value = dateOf(numberIn(vars.value, where));
  const rules = {
    fixOnBlur: booleanIn(vars.fixOnBlur, where),
    canEmpty: booleanIn(vars.canEmpty, where),
  };
  const before = typedIn(vars);

  function done(label: string, event: DateInputEvent): Successor {
    const step = after(value, event, rules);
    const next = step.asked === undefined || valueHeld ? value : step.asked;
    const typed = step.typed === undefined ? before : step.typed;
    return {
      label,
      to: {
        ...vars,
        ...written(typed, next),
        opened: openedHeld ? opened : (step.opened ?? opened),
        asked: step.asked === undefined ? [] : [numberOf(step.asked)],
      },
    };
  }

  const choices = opened ? dates.filter((date) => date !== null || rules.canEmpty) : [];
  return [
    opened ? done("dismiss", { kind: "dismiss" }) : done("open", { kind: "open" }),
    done("blur", { kind: "blur" }),
    ...texts.map((text, at) => done(`type_${at}`, { kind: "type", text, date: dateOf(at) })),
    ...choices.map((date) => done(`choose_${numberOf(date)}`, { kind: "choose", date })),
    ...(rules.canEmpty && value !== null ? [done("clear", { kind: "clear" })] : []),
    ...(openedHeld ? [{ label: "show", to: { ...vars, opened: !opened, asked: [] } }] : []),
    ...dates
      .filter((date) => date !== value)
      .map((date) => ({
        label: `give_${numberOf(date)}`,
        to: { ...vars, ...written(beside(before, date), date), asked: [] },
      })),
  ];
}
