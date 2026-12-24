import { optionToShow } from "#/packages/core/src/native-select-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, tlaText, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "NativeSelect";

type ListedOption = { readonly text: string; readonly disabled: boolean };

const on = (text: string): ListedOption => ({ text, disabled: false });
const off = (text: string): ListedOption => ({ text, disabled: true });

const lists: Readonly<Record<string, readonly ListedOption[]>> = {
  none: [],
  a: [on("a")],
  aOff: [off("a")],
  a_b: [on("a"), on("b")],
  b_a: [on("b"), on("a")],
  aOff_b: [off("a"), on("b")],
};

const listed = (list: readonly ListedOption[]) => tlaText(list.map((option) => ({ ...option })));

function listIn(vars: Vars): readonly ListedOption[] {
  const found = Object.values(lists).find((list) => listed(list) === tlaText(vars.options));
  if (found === undefined) {
    throw new Error(`${where}: the replay has no options ${tlaText(vars.options)}.`);
  }
  return found;
}

const firstEnabled = (list: readonly ListedOption[]) =>
  list.findIndex(({ disabled }) => !disabled) + 1;

export function nativeSelectSuccessors(
  vars: Vars,
  toShow: typeof optionToShow = optionToShow,
): Successor[] {
  const value = stringIn(vars.value, where);
  const shows = numberIn(vars.shows, where);
  const owed = booleanIn(vars.owed, where);
  const list = listIn(vars);
  const live = stringIn(vars.page, where) === "live";
  const shownFor = (held: string) =>
    toShow(
      held === "none" ? undefined : held,
      list.map(({ text, disabled }) => ({ value: text, disabled })),
      shows - 1,
    ) + 1;
  const writes = ["none", "a", "b"]
    .filter((held) => held !== value)
    .map((held) => ({
      label: `write_${held}`,
      to: { ...vars, value: held, shows: live ? shownFor(held) : shows },
    }));
  if (!live) return writes;
  const choices = list.flatMap(({ text, disabled }, at) =>
    disabled || at + 1 === shows
      ? []
      : [
          { label: `take_${text}`, to: { ...vars, value: text, shows: at + 1, owed: true } },
          { label: `refuse_${text}`, to: { ...vars, shows: at + 1, owed: true } },
        ],
  );
  const changes = Object.entries(lists).flatMap(([name, next]) => {
    const options = next.map((option) => ({ ...option }));
    const remade = {
      label: `remake_${name}`,
      to: { ...vars, options, shows: firstEnabled(next), owed: true },
    };
    return next === list || next.length !== list.length || shows === 0
      ? [remade]
      : [remade, { label: `edit_${name}`, to: { ...vars, options, owed: true } }];
  });
  return [
    ...writes,
    ...choices,
    ...changes,
    { label: "resetTheForm", to: { ...vars, shows: firstEnabled(list) } },
    ...(owed ? [{ label: "look", to: { ...vars, shows: shownFor(value), owed: false } }] : []),
    { label: "leave", to: { ...vars, page: "left", owed: false } },
  ];
}
