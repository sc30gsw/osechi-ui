import { parseAction } from "#/scripts/formal/state-graph.ts";
import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the SlideConfirm view";

export const title =
  "What a SlideConfirm does as its handle slides, as it is pressed, and as its action ends";

const statuses: Readonly<Record<string, string>> = {
  idle: "The button waits",
  pending: "The action runs",
  done: "The action is done",
  failed: "The action has failed",
};

const slides: Readonly<Record<string, string>> = {
  resting: "the handle is at rest",
  pressed: "a finger is on the handle",
  slid: "the slide was lost, and the finger is still down",
};

const places: Readonly<Record<string, string>> = {
  start: "the handle slid back to the start",
  "before the end": "the handle is on its way",
  end: "the handle is at the end",
};

const arms: Readonly<Record<string, string>> = {
  off: "",
  fresh: ", and it was pressed a moment ago",
  ready: ", and a second press confirms",
};

type Vars = Readonly<
  Record<"status" | "slide" | "place" | "arm" | "promises" | "runOf" | "run", TlaValue>
>;

export function state({ status, slide, place, arm }: Vars): string[] {
  const held = stringIn(slide, where);
  const handle =
    held === "sliding"
      ? wordsFor(places, stringIn(place, where), where)
      : wordsFor(slides, held, where);
  return [
    wordsFor(statuses, stringIn(status, where), where),
    `${handle}${wordsFor(arms, stringIn(arm, where), where)}`,
  ];
}

const steps: Readonly<Record<string, string>> = {
  pressTheHandle: "you put a finger on the handle",
  slideOnTheWay: "you slide it part of the way",
  slideToTheEnd: "you slide it to the end",
  slideBackToTheStart: "you slide it back to the start",
  letGo: "you let go",
  loseTheSlide: "you press Escape, or put a second finger down",
  theBrowserTakesTheFinger: "the press turns into a scroll",
  clickWithoutAPointer: "you press Enter, or assistive technology clicks",
  waitPastADoublePress: "half a second passes",
  waitUntilTheSecondPressIsLate: "the time for a second press ends",
  waitUntilDoneEnds: "the time of done ends",
};

export function step(action: string, { runOf, run }: Vars): string {
  const { action: verb } = parseAction(action);
  if (verb !== "land" && verb !== "refuse") return stepWords(steps, action, where);
  const call = Number(action.match(/\d+/)?.[0]);
  const counts = Array.isArray(runOf) && numberIn(runOf[call - 1], where) === numberIn(run, where);
  const which = counts ? "the action" : "an action that no longer counts";
  return verb === "land" ? `${which} ends well` : `${which} fails`;
}
