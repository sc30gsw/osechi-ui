import { stringIn, tlaText, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the scrub view";

export const title = "A drag of createMove or createRadialMove, from the press to its end";

const steps: Readonly<Record<string, string>> = {
  press: "Press the element",
  move: "Move the pointer",
  frame: "Wait until the browser draws",
  release: "Lift the pointer",
  cancel: "Let the browser take the touch over",
  settle: "Wait for the task after the release",
  elementGone: "Take the element away",
  dispose: "Dispose the owner",
};

const callbacks: Readonly<Record<string, string>> = {
  start: "onScrubStart",
  change: "onChange",
  changeEnd: "onChangeEnd",
  end: "onScrubEnd",
};

type Vars = {
  hook: TlaValue;
  phase: TlaValue;
  over: TlaValue;
  calls: TlaValue;
};

const phases: Readonly<Record<string, string>> = {
  resting: "waits for a press",
  dragging: "follows a drag",
  waiting: "follows a drag, and a position waits for the frame",
  ending: "has a drag to end",
};

export function state({ hook, phase, over }: Vars): string {
  const name = stringIn(hook, where) === "move" ? "createMove" : "createRadialMove";
  if (over === true) return `${name} is disposed`;
  const held = stringIn(phase, where);
  const told = phases[held];
  if (told === undefined) throw new Error(`${held} is no phase of the scrub model.`);
  return `${name} ${told}`;
}

export function step(action: string, _from: Vars, to: Vars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the scrub model.`);
  if (typeof to.calls !== "object" || to.calls === null) {
    throw new Error(`${where}: ${tlaText(to.calls)} is no sequence.`);
  }
  const ran = Object.values(to.calls).map((name) => callbacks[stringIn(name, where)]);
  return ran.length === 0 ? told : `${told}, and ${ran.join(", then ")} runs`;
}
