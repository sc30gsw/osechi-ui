import {
  hearsTheClick,
  navLinkOutcome,
  type NavLinkPress,
} from "#/packages/core/src/nav-link-states.ts";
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
  const heardIn = { click: hearsTheClick(disabled) ? "onClick" : "nothing", space: "onKeyDown" };
  const press = (label: string, kind: NavLinkPress, prevented: boolean): Successor => {
    const { toggles } = outcome(kind, { nested: true, button, disabled, prevented });
    return { label, to: { ...vars, ...(toggles ? moved : {}), heard: heardIn[kind] } };
  };
  return [
    press("click", "click", false),
    ...(hearsTheClick(disabled) ? [press("preventedClick", "click", true)] : []),
    press("space", "space", false),
    press("preventedSpace", "space", true),
    ...(asked === "none"
      ? []
      : [
          { label: "take", to: { ...vars, opened: latest, asked: "none" } },
          { label: "refuse", to: { ...vars, asked: "none" } },
        ]),
    ...(owned && asked === "none" ? [{ label: "write", to: { ...vars, opened: !opened } }] : []),
    { label: "switchDisabled", to: { ...vars, disabled: !disabled } },
  ];
}
