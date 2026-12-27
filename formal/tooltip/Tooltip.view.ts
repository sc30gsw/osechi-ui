import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "One Tooltip that keeps its own state, opens on hover and focus, and has both delays";

type TooltipVars = { opened: TlaValue; waits: TlaValue; dismissed: TlaValue };

export function state({ opened, waits, dismissed }: TooltipVars): string {
  const waited = stringIn(waits, "the Tooltip view");
  if (opened === true) {
    return waited === "close" ? "Open, until closeDelay ends" : "Open";
  }
  if (waited === "open") return "Closed, until openDelay ends";
  return dismissed === true ? "Closed by Escape: a move and a focus open nothing" : "Closed";
}

const steps: Readonly<Record<string, string>> = {
  pointerEnters: "the pointer enters the target",
  pointerMoves: "the pointer moves on the target",
  pointerLeaves: "the pointer leaves the target",
  focusArrives: "the focus reaches the target",
  focusLeaves: "the focus leaves the target",
  pressTarget: "you press the target",
  pressOutside: "you press the page outside",
  escape: "you press Escape",
  delayEnds: "the delay ends",
  agentOpens: "an agent opens it",
  agentCloses: "an agent closes it",
  targetGoes: "the app puts another target in its place",
  appDisables: "the app disables it",
  appEnables: "the app enables it",
  appChanges: "the app changes opened",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the Tooltip model.`);
  return told;
}
