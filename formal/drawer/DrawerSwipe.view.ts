import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the drawer swipe view";

export const title =
  "One Drawer with two places to rest, as a finger pulls it, in an app that lets it close";

type Vars = {
  opened: TlaValue;
  finger: TlaValue;
  said: TlaValue;
};

const fingers: Readonly<Record<string, string>> = {
  up: "Open, no finger is on it",
  held: "Open, a finger rests on it",
  dragging: "Open, a finger drags it",
};

export function state(vars: Vars): string {
  const finger = fingers[stringIn(vars.finger, where)];
  if (finger === undefined) throw new Error(`${where}: no such finger.`);
  if (vars.opened !== true) return "Closed";
  return finger;
}

const steps: Readonly<Record<string, string>> = {
  open: "the app shows it",
  appCloses: "the app closes it",
  appMovesTo: "the app asks for another point",
  press: "a finger goes down on it",
  pressHandle: "a finger goes down on its handle",
  pressOnAGestureOfItsOwn: "a finger goes down on a part that keeps the press",
  move: "the finger moves toward opening or closing",
  moveAcross: "the finger moves along the other axis",
  release: "the finger lets go, at rest or in a flick",
  browserTakesThePointer: "the browser takes the finger",
  swipeIsTurnedOff: "the app turns the swipe off",
};

export function step(label: string, _: Vars, to: Vars): string {
  const told = stepWords(steps, label, where);
  const said = stringIn(to.said, where);
  if (said === "nothing") return told;
  return said === "close"
    ? `${told}, and the app is asked to close it`
    : `${told}, and the app is told of the ${said} point`;
}
