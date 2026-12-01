import {
  type Room,
  scrollTheKeyStarts,
  type Way,
} from "#/apps/playground/tests/support/key-scroll.ts";
import type { Key } from "#/formal/tabs/roving-list.ts";

type Phase = "ready" | "updated" | "keyDone" | "aimed" | "down" | "done";
type Scroll = "still" | "asked" | "moving";
type Hit = "none" | "theTab" | "elsewhere";

let earlierEnd!: boolean;
let onlyKeysMoveThePage!: boolean;
let phase: Phase = "ready";
let scroll: Scroll = "still";
let awaited: Way | null = null;
let movedSinceAimed = false;
let downOn: Hit = "none";
let clickOn: Hit = "none";
let reported = false;

function browserScrolls(key: Key, prevented: boolean, room: Room): boolean {
  if (prevented) return false;
  if (key === "ArrowUp" || key === "Home") return room.up;
  if (key === "ArrowDown" || key === "End") return room.down;
  if (key === "ArrowLeft") return room.left;
  if (key === "ArrowRight") return room.right;
  return false;
}

function hit(): Hit {
  return movedSinceAimed ? "elsewhere" : "theTab";
}

function scrollEndReachesTheDrive() {
  if (phase === "keyDone") awaited = null;
}

export const renderingUpdate = () => {
  if (phase !== "ready" || earlierEnd) return;
  phase = "updated";
};

export const pressKey = (key: Key, prevented: boolean, room: Room) => {
  if (phase !== "updated") return;
  if (browserScrolls(key, prevented, room)) scroll = "asked";
  awaited = scrollTheKeyStarts(key, prevented, room);
  phase = "keyDone";
};

export const aim = () => {
  if (phase !== "ready" && !(phase === "keyDone" && awaited === null)) return;
  movedSinceAimed = false;
  phase = "aimed";
};

export const mouseDown = () => {
  if (phase !== "aimed") return;
  downOn = hit();
  phase = "down";
};

export const mouseUp = () => {
  if (phase !== "down") return;
  clickOn = downOn === "theTab" && hit() === "theTab" ? "theTab" : "elsewhere";
  reported = clickOn !== "theTab";
  phase = "done";
};

export const pageScrolls = () => {
  if (scroll === "still") return;
  scroll = "moving";
  movedSinceAimed = true;
};

export const scrollEnds = () => {
  if (scroll !== "moving") return;
  scroll = "still";
  scrollEndReachesTheDrive();
};

export const anEarlierScrollEnds = () => {
  if (!earlierEnd) return;
  earlierEnd = false;
  scrollEndReachesTheDrive();
};

export const somethingElseMovesThePage = () => {
  if (onlyKeysMoveThePage || movedSinceAimed) return;
  movedSinceAimed = true;
};

/** @terminating */
export const theClickIsOver = () => phase === "done";

export const aClickThatMissesItsTabIsReported = () =>
  phase !== "done" || clickOn === "theTab" || reported;

export const whereOnlyKeysMoveThePageEveryClickLandsOnItsTab = () =>
  !onlyKeysMoveThePage || phase !== "done" || clickOn === "theTab";
