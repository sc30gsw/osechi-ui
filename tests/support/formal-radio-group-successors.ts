import { tabStopOf, valueAsked } from "#/packages/core/src/radio-group-states.ts";
import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, recordIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const none = "none";
const unset = "unset";
const radios = ["a", "b"];
const items = [...radios, "c"];
const groupRules = ["free", "readOnly", "disabled"];

const radioOf = (value: string) => (radios.includes(value) ? value : none);

export function radioGroupSuccessors(
  vars: Vars,
  { asked = valueAsked<string> }: { readonly asked?: typeof valueAsked<string> } = {},
): Successor[] {
  const where = "RadioGroup";
  const [own, app, rule, ticked] = [vars.own, vars.app, vars.rule, vars.ticked].map((value) =>
    stringIn(value, where),
  );
  const owed = booleanIn(vars.owed, where);
  const valueOf = (given: string) => (given === unset ? own : given);
  const value = valueOf(app);
  const shown = (next: string, shows: string) => (next === value ? shows : radioOf(next));
  const writes = [unset, none, ...items]
    .filter((next) => next !== app)
    .map((next) => ({
      label: `write_${next}`,
      to: { ...vars, app: next, ticked: shown(valueOf(next), ticked) },
    }));
  const follows = groupRules
    .filter((next) => next !== rule)
    .map((next) => ({ label: `follow_${next}`, to: { ...vars, rule: next } }));
  const presses = items.flatMap((item) => {
    const isRadio = radios.includes(item);
    if (isRadio && (rule === "disabled" || ticked === item)) return [];
    const next = asked(item, { readOnly: rule === "readOnly" }) ?? value;
    const to = (held: string) => ({
      ...vars,
      ticked: shown(held, isRadio ? item : ticked),
      owed: isRadio || owed,
    });
    return app === unset
      ? [{ label: `press_${item}`, to: { ...to(next), own: next } }]
      : [
          { label: `take_${item}`, to: { ...to(next), app: next } },
          { label: `refuse_${item}`, to: to(value) },
        ];
  });
  const look = owed
    ? [{ label: "look", to: { ...vars, owed: false, ticked: radioOf(value) } }]
    : [];
  return [...writes, ...follows, ...presses, ...look];
}

type CardState = {
  readonly card: string;
  readonly checked: boolean;
  readonly disabled: boolean;
};

type CardsKernel = {
  readonly stop: typeof tabStopOf<CardState>;
  readonly step: typeof stepPastDisabled;
};

export function radioCardsSuccessors(
  vars: Vars,
  { stop = tabStopOf, step = stepPastDisabled }: Partial<CardsKernel> = {},
): Successor[] {
  const where = "RadioCards";
  const value = stringIn(vars.value, where);
  const focus = stringIn(vars.focus, where);
  const off = recordIn(vars.off, where);
  const isOff = (card: string) => booleanIn(off[card], where);
  const writes = [none, ...items]
    .filter((next) => next !== value)
    .map((next) => ({ label: `write_${next}`, to: { ...vars, value: next } }));
  const switches = items
    .filter((card) => card !== focus)
    .map((card) => ({
      label: `switch_${card}`,
      to: { ...vars, off: { ...off, [card]: !isOff(card) } },
    }));
  const reached = stop(
    items.map((card) => ({ card, checked: card === value, disabled: isOff(card) })),
  );
  if (focus === none) {
    return [
      ...writes,
      ...switches,
      ...(reached === undefined ? [] : [{ label: "tab", to: { ...vars, focus: reached.card } }]),
    ];
  }
  const moves = [
    ["next", "ArrowDown"],
    ["previous", "ArrowUp"],
  ].flatMap(([name, key]) => {
    const stepped = step(
      items.map(isOff),
      items.indexOf(focus),
      key,
      { vertical: true, rightToLeft: false, loop: true },
      "everyMove",
    );
    if (!stepped.handled) return [];
    const to = items[stepped.to];
    return [
      { label: `take_${name}`, to: { ...vars, focus: to, value: to } },
      { label: `refuse_${name}`, to: { ...vars, focus: to } },
    ];
  });
  return [...writes, ...switches, { label: "leave", to: { ...vars, focus: none } }, ...moves];
}
