import {
  type DateInputEvent,
  dateInputAfter,
  textBeside,
  type TypedText,
} from "#/packages/dates/src/internal-date-input-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "DateInput";
const dates = { none: null, first: "2026-01-01", last: "2026-01-02" } as const;
const texts = { none: "", first: "January 1, 2026", last: "January 2, 2026", other: "no date" };

type Name = keyof typeof dates;
type TextName = keyof typeof texts;

const isName = (name: string): name is Name => name in dates;
const isTextName = (name: string): name is TextName => name in texts;

const names = Object.keys(dates).filter(isName);
const textNames = Object.keys(texts).filter(isTextName);

function dateNamed(name: string) {
  if (!isName(name)) throw new Error(`${where}: ${name} names no date.`);
  return dates[name];
}

const nameOf = (date: string | null) => names.find((name) => dates[name] === date) ?? "unknown";

const typedIn = (vars: Vars): TypedText | null => {
  const typed = stringIn(vars.typed, where);
  return isTextName(typed)
    ? { text: texts[typed], beside: dateNamed(stringIn(vars.beside, where)) }
    : null;
};

const written = (typed: TypedText | null, value: string | null) => ({
  value: nameOf(value),
  typed: textNames.find((name) => texts[name] === typed?.text) ?? "nothing",
  beside: nameOf(typed === null ? value : typed.beside),
});

export function dateInputSuccessors(
  vars: Vars,
  { after, beside } = { after: dateInputAfter, beside: textBeside },
): Successor[] {
  const opened = booleanIn(vars.opened, where);
  const openedHeld = booleanIn(vars.openedHeld, where);
  const valueHeld = booleanIn(vars.valueHeld, where);
  const value = dateNamed(stringIn(vars.value, where));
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
        asked: step.asked === undefined ? "nothing" : nameOf(step.asked),
      },
    };
  }

  const choices = opened ? names.filter((name) => name !== "none" || rules.canEmpty) : [];
  return [
    opened ? done("dismiss", { kind: "dismiss" }) : done("open", { kind: "open" }),
    done("blur", { kind: "blur" }),
    ...textNames.map((name) =>
      done(`write("${name}")`, {
        kind: "type",
        text: texts[name],
        date: isName(name) ? dates[name] : null,
      }),
    ),
    ...choices.map((name) => done(`choose("${name}")`, { kind: "choose", date: dates[name] })),
    ...(rules.canEmpty && value !== null ? [done("clear", { kind: "clear" })] : []),
    ...(openedHeld ? [{ label: "show", to: { ...vars, opened: !opened, asked: "nothing" } }] : []),
    ...names
      .filter((name) => dates[name] !== value)
      .map((name) => ({
        label: `give("${name}")`,
        to: { ...vars, ...written(beside(before, dates[name]), dates[name]), asked: "nothing" },
      })),
  ];
}
