import { answerTo, isShown, type PopoverAsk } from "#/packages/core/src/popover-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Popover";

const anywhere = {
  pressTarget: "target-press",
  pressContextMenu: "context-press",
  pressOutside: "outside-press",
  agentOpens: "agent-open",
  agentCloses: "agent-close",
} as const satisfies Record<string, PopoverAsk>;

const whileShown = {
  escapeInside: "escape-inside",
  escapeElsewhere: "escape-elsewhere",
  back: "back",
} as const satisfies Record<string, PopoverAsk>;

export function popoverSuccessors(vars: Vars, answers = answerTo): Successor[] {
  const opened = booleanIn(vars.opened, where);
  const settings = {
    controlled: booleanIn(vars.controlled, where),
    disabled: booleanIn(vars.disabled, where),
    closeOnEscape: booleanIn(vars.escapeCloses, where),
    closeOnClickOutside: booleanIn(vars.outsideCloses, where),
  };
  const said = { asked: "nothing", dismissed: false, focusReturned: false };
  const answer = ([label, ask]: [string, PopoverAsk]): Successor => {
    const { asksFor, dismisses, returnsFocus } = answers(ask, opened, settings);
    const moves = asksFor !== undefined;
    return {
      label,
      to: {
        ...vars,
        opened: moves && !settings.controlled ? asksFor : opened,
        asked: moves && settings.controlled ? (asksFor ? "open" : "close") : "nothing",
        dismissed: dismisses,
        focusReturned: returnsFocus,
      },
    };
  };
  const asked = stringIn(vars.asked, where);
  const app = (label: string, changed: Vars): Successor => ({
    label,
    to: { ...vars, ...said, ...changed },
  });
  return [
    ...Object.entries(anywhere).map(answer),
    ...(isShown(opened, settings.disabled) ? Object.entries(whileShown).map(answer) : []),
    ...(asked === "nothing" ? [] : [app("appGrants", { opened: asked === "open" })]),
    ...(settings.controlled ? [app("appChanges", { opened: !opened })] : []),
    app("appDisables", { disabled: !settings.disabled }),
  ];
}
