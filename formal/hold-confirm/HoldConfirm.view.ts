import { parseAction } from "#/scripts/formal/state-graph.ts";
import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the HoldConfirm view";

export const title =
  "What a HoldConfirm does as it is held, pressed shortly, and as its action ends";

const rests: Readonly<Record<string, string>> = {
  idle: "It waits",
  pending: "The action runs",
  done: "The action is done",
  failed: "The action has failed",
};

const hints: Readonly<Record<string, string>> = {
  tooSoon: "It shows the hint, and a press so soon after does nothing",
  ready: "It shows the hint, and a second press confirms",
};

type Vars = {
  status: TlaValue;
  press: TlaValue;
  arm: TlaValue;
  promises: TlaValue;
  runOf: TlaValue;
  run: TlaValue;
};

export function state({ status, press, arm }: Vars): string {
  if (press === "holding") return "It is held, and fills";
  return arm === "off"
    ? wordsFor(rests, stringIn(status, where), where)
    : wordsFor(hints, stringIn(arm, where), where);
}

const steps: Readonly<Record<string, string>> = {
  pressDown: "you press the button and keep it down",
  fill: "the hold reaches its full time",
  release: "you let go",
  cancel: "you press Escape, or the press turns into a scroll",
  clickWithoutAPress: "assistive technology clicks the button",
  waitPastADoublePress: "half a second passes",
  waitUntilTheSecondPressIsLate: "the time for a second press ends",
  waitUntilDoneEnds: "the time of done ends",
  theAppTakesTheStatusAndGivesItBack: "the app holds the status for a moment",
};

const promisesOf = ({ promises }: Vars) => JSON.stringify(promises).split(",");

export function step(action: string, from: Vars, to: Vars): string {
  const { action: verb } = parseAction(action);
  if (verb !== "land" && verb !== "refuse") return stepWords(steps, action, where);
  const after = promisesOf(to);
  const call = promisesOf(from).findIndex((promise, at) => promise !== after[at]);
  const counts =
    Array.isArray(from.runOf) && numberIn(from.runOf[call], where) === numberIn(from.run, where);
  const which = counts ? "the action" : "an action that no longer counts";
  return verb === "land" ? `${which} ends well` : `${which} fails`;
}
