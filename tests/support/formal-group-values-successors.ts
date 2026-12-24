import { type GroupRules, isLocked, valuesAfter } from "#/packages/core/src/group-values-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, keyOf, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "GroupValues";

const none = ["none"];

const written: Readonly<Record<string, readonly string[]>> = {
  none,
  empty: [],
  a: ["a"],
  c: ["c"],
  a_c: ["a", "c"],
  c_a: ["c", "a"],
};

const ruleNames = ["free", "limit", "readOnly", "disabled"] as const;

export const groupRulesOf = (rule: string): GroupRules => ({
  disabled: rule === "disabled",
  readOnly: rule === "readOnly",
  maxSelectedValues: rule === "limit" ? 1 : undefined,
});

type Kernel = {
  readonly locked: (values: readonly string[], item: string, rules: GroupRules) => boolean;
  readonly after: (values: readonly string[], item: string, rules: GroupRules) => readonly string[];
};

export function groupValuesSuccessors(
  vars: Vars,
  { locked = isLocked, after = valuesAfter }: Partial<Kernel> = {},
): Successor[] {
  const own = vars.own as string[];
  const app = vars.app as string[];
  const ticked = booleanIn(vars.ticked, where);
  const owed = booleanIn(vars.owed, where);
  const rule = stringIn(vars.rule, where);
  const rules = groupRulesOf(rule);
  const holds = (given: readonly string[]) => keyOf([...given]) !== keyOf(none);
  const valueOf = (given: readonly string[]) => (holds(given) ? given : own);
  const value = valueOf(app);
  const shown = (next: readonly string[], shows: boolean) =>
    value.includes("a") === next.includes("a") ? shows : next.includes("a");
  const writes = Object.entries(written)
    .filter(([, next]) => keyOf([...next]) !== keyOf(app))
    .map(([name, next]) => ({
      label: `write_${name}`,
      to: { ...vars, app: [...next], ticked: shown(valueOf(next), ticked) },
    }));
  const follows = ruleNames
    .filter((next) => next !== rule)
    .map((next) => ({ label: `follow_${next}`, to: { ...vars, rule: next } }));
  const presses = ["a", "c"].flatMap((item) => {
    const isBox = item === "a";
    if (isBox && locked(value, item, rules)) return [];
    const next = [...after(value, item, rules)];
    const to = (values: readonly string[]) => ({
      ...vars,
      ticked: shown(values, isBox ? !ticked : ticked),
      owed: isBox || owed,
    });
    return holds(app)
      ? [
          { label: `take_${item}`, to: { ...to(next), app: next } },
          { label: `refuse_${item}`, to: to(value) },
        ]
      : [{ label: `press_${item}`, to: { ...to(next), own: next } }];
  });
  const look = owed
    ? [{ label: "look", to: { ...vars, owed: false, ticked: value.includes("a") } }]
    : [];
  return [...writes, ...follows, ...presses, ...look];
}
