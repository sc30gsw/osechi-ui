import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the drawer swipe view";

export const title =
  "One Drawer as a finger swipes it, with one place to rest or two, and an app that may keep it open";

type Vars = {
  opened: TlaValue;
  snap: TlaValue;
  snaps: TlaValue;
  finger: TlaValue;
  offset: TlaValue;
  refuses: TlaValue;
  said: TlaValue;
};

const fingers: Readonly<Record<string, string>> = {
  up: "No finger is on it",
  held: "A finger rests on it",
  dragging: "A finger drags it",
};

export function state(vars: Vars): string[] {
  const finger = fingers[stringIn(vars.finger, where)];
  if (finger === undefined) throw new Error(`${where}: no such finger.`);
  if (vars.opened !== true) return ["It is closed"];
  return [
    vars.snaps === true ? `It rests at the ${stringIn(vars.snap, where)} point` : "It is open",
    finger,
    `It is moved by ${numberIn(vars.offset, where)} of 8`,
  ];
}

const steps: Readonly<Record<string, string>> = {
  open: "the app opens it",
  appCloses: "the app closes it",
  appMovesTo_half: "the app asks for the half point",
  appMovesTo_full: "the app asks for the full point",
  press: "a finger goes down on it",
  pressHandle: "a finger goes down on its handle",
  pressOnAGestureOfItsOwn: "a finger goes down on a part that keeps the press",
  move_m4: "the finger moves half the size toward opening",
  move_0: "the finger moves back to where it went down",
  move_1: "the finger moves a little toward closing",
  move_4: "the finger moves half the size toward closing",
  moveAcross: "the finger moves along the other axis",
  release_still: "the finger lets go after a rest",
  release_closing: "the finger lets go with a flick toward closing",
  release_opening: "the finger lets go with a flick toward opening",
  browserTakesThePointer: "the browser takes the finger",
  swipeIsTurnedOff: "the app turns the swipe off",
};

export function step(action: string, _: Vars, to: Vars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the drawer swipe model.`);
  const said = stringIn(to.said, where);
  if (said === "nothing") return told;
  return said === "close"
    ? `${told}, and the app is asked to close it`
    : `${told}, and the app is told of the ${said} point`;
}
