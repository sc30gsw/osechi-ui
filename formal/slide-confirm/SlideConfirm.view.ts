import { parseAction } from "#/scripts/formal/state-graph.ts";
import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the SlideConfirm view";

export const title =
  "What a SlideConfirm does as its handle slides, as it is pressed, and as its action ends";

const statuses: Readonly<Record<string, string>> = {
  idle: "The button waits, or says that the last try failed",
  pending: "The action runs",
  done: "The action is done",
  failed: "The button waits, or says that the last try failed",
};

const slides: Readonly<Record<string, string>> = {
  pressed: "A finger is on the handle",
  sliding: "The handle is on its way",
  ignoresAPointerClick: "The slide was given up, and the handle is back",
};

const asking = "The button asks for a second press";

type Vars = Readonly<
  Record<"status" | "slide" | "finger" | "place" | "arm" | "promises" | "runOf" | "run", TlaValue>
>;

export function state({ status, slide, finger, place, arm }: Vars): string {
  const held = stringIn(slide, where);
  if (stringIn(finger, where) === "down") {
    return stringIn(place, where) === "end"
      ? "The handle is at the end"
      : wordsFor(slides, held, where);
  }
  return stringIn(arm, where) === "off"
    ? wordsFor(statuses, stringIn(status, where), where)
    : asking;
}

const steps: Readonly<Record<string, string>> = {
  pressTheHandle: "you put a finger on the handle",
  slideOnTheWay: "you slide it part of the way",
  slideToTheEnd: "you slide it to the end",
  slideBackToTheStart: "you slide it back to the start",
  letGo: "you let go",
  letGoOffTheButton: "you let go off the button",
  loseTheSlide: "you press Escape, or put a second finger down",
  theBrowserTakesTheFinger: "the press turns into a scroll",
  clickWithoutAPointer: "you press Enter, or assistive technology clicks",
  pressBesideTheHandle: "you press beside the handle",
  waitPastADoublePress: "half a second passes",
  waitUntilTheSecondPressIsLate: "the time for a second press ends",
  waitUntilDoneEnds: "the time of done ends",
};

const ends = { land: "the action ends well", refuse: "the action fails" } as const;

function settled(verb: keyof typeof ends, before: Vars, after: Vars): string {
  const { promises, runOf, run } = before;
  if (!Array.isArray(promises) || !Array.isArray(runOf) || !Array.isArray(after.promises)) {
    throw new Error(`${where}: the model holds no list of promises.`);
  }
  const now = after.promises;
  const call = promises.findIndex((promise, index) => promise !== now[index]);
  const counts = numberIn(runOf[call], where) === numberIn(run, where);
  return counts ? ends[verb] : "the promise of an earlier run settles";
}

const asks = (vars: Vars) => state(vars) === asking;

const isDown = ({ finger }: Vars) => stringIn(finger, where) === "down";
const isGivenUp = (vars: Vars) =>
  isDown(vars) && stringIn(vars.slide, where) === "ignoresAPointerClick";
const letsGo = (verb: string) => verb === "letGo" || verb === "letGoOffTheButton";

const leavesAnEarlierPressWaiting = (before: Vars, after: Vars) =>
  isDown(before) && stringIn(before.arm, where) !== "off" && asks(after);

export function step(action: string, before: Vars, after: Vars): string | null {
  const { action: verb } = parseAction(action);
  if (isGivenUp(before) && !letsGo(verb)) return null;
  if (leavesAnEarlierPressWaiting(before, after)) return null;
  return verb === "land" || verb === "refuse"
    ? settled(verb, before, after)
    : stepWords(steps, action, where);
}
