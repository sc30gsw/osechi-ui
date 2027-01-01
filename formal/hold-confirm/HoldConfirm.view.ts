import { parseAction } from "#/scripts/formal/state-graph.ts";
import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the HoldConfirm view";

export const title =
  "What a HoldConfirm does as it is held, pressed shortly, and as its action ends";

const statuses: Readonly<Record<string, string>> = {
  idle: "The button waits",
  pending: "The action runs",
  done: "The action is done",
  failed: "The action has failed",
};

const presses: Readonly<Record<string, string>> = {
  none: "nobody presses it",
  holding: "it is held, and fills",
  held: "it is still held after it was full",
};

const arms: Readonly<Record<string, string>> = {
  off: "",
  fresh: ", and it was pressed a moment ago",
  ready: ", and a second press confirms",
};

type Vars = {
  status: TlaValue;
  press: TlaValue;
  arm: TlaValue;
  promises: TlaValue;
  runOf: TlaValue;
  run: TlaValue;
};

export function state({ status, press, arm }: Vars): string[] {
  return [
    wordsFor(statuses, stringIn(status, where), where),
    `${wordsFor(presses, stringIn(press, where), where)}${wordsFor(arms, stringIn(arm, where), where)}`,
  ];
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

export function step(action: string, { runOf, run }: Vars): string {
  const { action: verb } = parseAction(action);
  if (verb !== "land" && verb !== "refuse") return stepWords(steps, action, where);
  const call = Number(action.match(/\d+/)?.[0]);
  const counts = Array.isArray(runOf) && numberIn(runOf[call - 1], where) === numberIn(run, where);
  const which = counts ? "the action" : "an action that no longer counts";
  return verb === "land" ? `${which} ends well` : `${which} fails`;
}
