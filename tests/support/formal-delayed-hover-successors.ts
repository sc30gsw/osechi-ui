import { askedAfter, type HoverRequest } from "#/packages/core/src/delayed-hover-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "DelayedHover";
const none = "none";
const delay = 100;

export function delayedHoverSuccessors(vars: Vars, asked = askedAfter): Successor[] {
  if (!booleanIn(vars.live, where)) {
    return ["askOpen", "askClose"].map((label) => ({ label, to: vars }));
  }
  const waiting = stringIn(vars.waiting, where);
  const openDelays = booleanIn(vars.openDelays, where);
  const closeDelays = booleanIn(vars.closeDelays, where);
  const step = (label: string, changed: Vars): Successor => ({
    label,
    to: { ...vars, called: none, ...changed },
  });
  const ask = (label: string, request: HoverRequest, delays: boolean) => {
    const { runs, waits } = asked(request, delays ? delay : 0);
    return step(label, {
      last: request,
      waiting: waits ?? none,
      ...(runs === undefined ? {} : { called: runs, told: runs }),
    });
  };
  return [
    ask("askOpen", "open", openDelays),
    ask("askClose", "close", closeDelays),
    ...(waiting === none
      ? []
      : [step("delayEnds", { waiting: none, called: waiting, told: waiting })]),
    step("switchOpenDelay", { openDelays: !openDelays }),
    step("switchCloseDelay", { closeDelays: !closeDelays }),
    step("leave", { live: false, waiting: none }),
  ];
}
