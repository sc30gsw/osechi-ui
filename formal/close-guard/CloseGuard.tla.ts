import { TLA } from "tla";
import { afterAnswer } from "#/packages/core/src/close-guard-states.ts";

type Turn = "none" | "first" | "second";

let opened = true;
let turn: Turn = "none";
let forgotten: Turn = "none";
let left = false;
let told = false;

const isIdle = () => turn === "none";

const answer = (from: Turn, allows: boolean) => {
  const isForTheRequest = from === turn;
  const unasked = left ? 2 : from === "first" ? 1 : 0;
  const after = afterAnswer(isForTheRequest, allows, unasked);
  told = after === "closes";
  if (after === "asks-the-next") turn = left ? "first" : "second";
  else if (after !== "nothing") turn = "none";
  left = false;
};

export const askToClose = () => {
  if (!opened) return;
  told = false;
  if (turn !== "none" && !left) return;
  if (left && forgotten !== "none") return;
  if (left) forgotten = turn;
  turn = "first";
  left = false;
};

export const guardAllows = () => {
  if (turn === "none") return;
  const wasLast = turn === "second" && !left;
  const next: Turn = left ? "first" : wasLast ? "none" : "second";
  answer(turn, true);
  if (told !== wasLast) throw new Error("onlyTheLastGuardCloses");
  if (turn !== next) throw new Error("aPermissionAsksTheNextGuard");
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
  if (turn === "none" || forgotten !== "none" || left) return;
  told = false;
  left = true;
};

export const appCloses = () => {
  if (!opened || forgotten !== "none") return;
  opened = false;
  told = false;
  forgotten = turn;
  turn = "none";
  left = false;
};

export const appOpens = () => {
  if (opened) return;
  opened = true;
  told = false;
};

export const aClosedLayerAsksNoGuard = () => opened || turn === "none";

export const theAppIsToldOnlyWhileOpen = () => !told || (opened && turn === "none");

export const theAppIsToldOnlyAfterTheSecondGuard = TLA.always(
  (before: { turn: Turn; told: boolean; left: boolean }) =>
    !told || before.told || (before.turn === "second" && !before.left),
);
