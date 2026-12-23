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
  active: TlaValue;
  waiting: TlaValue;
  ending: TlaValue;
  over: TlaValue;
  calls: TlaValue;
};

export function state({ hook, active, waiting, ending, over }: Vars): string {
  const name = stringIn(hook, where) === "move" ? "createMove" : "createRadialMove";
  if (over === true) return `${name} is disposed`;
  if (active === true) {
    return `${name} follows a drag${waiting === true ? ", and a position waits for the frame" : ""}`;
  }
  return ending === true ? `${name} has a drag to end` : `${name} waits for a press`;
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
