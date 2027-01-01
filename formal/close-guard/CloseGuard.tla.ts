import { TLA } from "tla";
import { afterAnswer } from "#/packages/core/src/close-guard-states.ts";

type Turn = "none" | "first" | "second";

let opened = true;
let turn: Turn = "none";
let forgotten: Turn = "none";
let told = false;

const isIdle = () => turn === "none";

const answer = (from: Turn, allows: boolean) => {
  const isForTheRequest = from === turn;
  const after = afterAnswer(isForTheRequest, allows, from === "first" ? 1 : 0);
  told = after === "closes";
  if (after === "asks-the-next") turn = "second";
  else if (after !== "nothing") turn = "none";
};

export const askToClose = () => {
  if (!opened) return;
  told = false;
  if (turn === "none") turn = "first";
};

export const guardAllows = () => {
  if (turn === "none") return;
  const wasSecond = turn === "second";
  answer(turn, true);
  if (told !== wasSecond) throw new Error("onlyTheLastGuardCloses");
  const next: Turn = wasSecond ? "none" : "second";
  if (turn !== next) throw new Error("theFirstPermissionAsksTheSecondGuard");
};

export const guardRefuses = () => {
  if (turn === "none") return;
  answer(turn, false);
  if (told || !isIdle()) throw new Error("aRefusalEndsTheRequest");
};

const answersLate = (allows: boolean) => {
  if (forgotten === "none") return;
  const before = turn;
  const after = afterAnswer(false, allows, forgotten === "first" ? 1 : 0);
  told = after === "closes";
  forgotten = "none";
  if (after !== "nothing" || turn !== before) throw new Error("aLateAnswerDoesNothing");
};

export const forgottenGuardAllows = () => answersLate(true);

export const forgottenGuardRefuses = () => answersLate(false);

export const askedGuardLeaves = () => {
  if (turn === "none" || forgotten !== "none") return;
  told = false;
  forgotten = turn;
  turn = "none";
};

export const appCloses = () => {
  if (!opened || forgotten !== "none") return;
  opened = false;
  told = false;
  forgotten = turn;
  turn = "none";
};

export const appOpens = () => {
  if (opened) return;
  opened = true;
  told = false;
};

export const aClosedLayerAsksNoGuard = () => opened || turn === "none";

export const theAppIsToldOnlyWhileOpen = () => !told || (opened && turn === "none");

export const theAppIsToldOnlyAfterTheSecondGuard = TLA.always(
  (before: { turn: Turn; told: boolean }) => !told || before.told || before.turn === "second",
);
