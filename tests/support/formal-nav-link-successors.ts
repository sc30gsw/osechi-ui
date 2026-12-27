import { navLinkOutcome, type NavLinkPress } from "#/packages/core/src/nav-link-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "NavLink";

export function navLinkSuccessors(
  vars: Vars,
  outcome: typeof navLinkOutcome = navLinkOutcome,
): Successor[] {
  const owned = booleanIn(vars.owned, where);
  const button = booleanIn(vars.button, where);
  const disabled = booleanIn(vars.disabled, where);
  const opened = booleanIn(vars.opened, where);
  const asked = stringIn(vars.asked, where);
  const latest = asked === "none" ? opened : asked === "open";
  const moved = owned ? { asked: latest ? "closed" : "open" } : { opened: !opened };
  const handlers = { click: "onClick", space: "onKeyDown" };
  const press = (
    label: string,
    kind: NavLinkPress,
    { prevented = false, repeated = false } = {},
  ): Successor => {
    const pressed = { nested: true, button, disabled, prevented, repeated };
    const { hears, prevents, toggles } = outcome(kind, pressed);
    const heard = hears ? handlers[kind] : "nothing";
    return {
      label,
      to: { ...vars, ...(toggles ? moved : {}), heard, stopped: prevented || prevents },
    };
  };
  const preventedClick = press("preventedClick", "click", { prevented: true });
  return [
    press("click", "click"),
    ...(preventedClick.to.heard === "nothing" ? [] : [preventedClick]),
    press("space", "space"),
    press("heldSpace", "space", { repeated: true }),
    press("preventedSpace", "space", { prevented: true }),
    ...(asked === "none"
      ? []
      : [
          { label: "take", to: { ...vars, opened: latest, asked: "none" } },
          { label: "refuse", to: { ...vars, asked: "none" } },
        ]),
    ...(owned && asked === "none" ? [{ label: "write", to: { ...vars, opened: !opened } }] : []),
    ...(asked === "none"
      ? [{ label: "switchDisabled", to: { ...vars, disabled: !disabled } }]
      : []),
  ];
}
