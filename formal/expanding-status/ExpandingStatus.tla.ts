import { askedFor } from "#/packages/animated/src/internal-expanding-status-states.ts";
import type { ExpandingStatusAsk } from "#/packages/animated/src/internal-expanding-status-states.ts";

type Request = "none" | "open" | "closed";
type Focus = "target" | "card" | "nowhere" | "elsewhere";

let owned!: boolean;
let outsideCloses!: boolean;
let escapeCloses!: boolean;
let opened!: boolean;
let asked: Request = "none";
let focus: Focus = "nowhere";

const latest = () => (asked === "none" ? opened : asked === "open");

const shows = (next: boolean) => {
  opened = next;
  if (!next && focus === "card") focus = "target";
};

const checkWhatCloses = (what: ExpandingStatusAsk, next: boolean | undefined) => {
  if (what === "outside-press" && next !== undefined && !outsideCloses) {
    throw new Error("aPressOutsideClosesOnlyWhereTheAppLetsIt");
  }
  const escapes = what === "escape-inside" || what === "escape-nowhere";
  if (escapes && next !== undefined && !escapeCloses) {
    throw new Error("escapeClosesOnlyWhereTheAppLetsIt");
  }
  if (what === "escape-elsewhere" && next !== undefined) {
    throw new Error("escapeOnAnotherControlIsNotOurs");
  }
};

const checkWhatStays = (what: ExpandingStatusAsk, next: boolean | undefined) => {
  if (!latest() || next !== undefined) return;
  if (what === "card-press") throw new Error("aPressOfTheOpenCardCloses");
  if (what === "outside-press" && outsideCloses) throw new Error("aPressOutsideCloses");
  const escapes = what === "escape-inside" || what === "escape-nowhere";
  if (escapes && escapeCloses) throw new Error("escapeCloses");
};

const ask = (what: ExpandingStatusAsk) => {
  const was = latest();
  const openedBefore = opened;
  const next = askedFor(what, was, {
    closeOnClickOutside: outsideCloses,
    closeOnEscape: escapeCloses,
  });
  checkWhatCloses(what, next);
  checkWhatStays(what, next);
  if (what === "target-press" && next !== !was) throw new Error("eachPressTurnsTheLatestState");
  if (what !== "target-press" && next === true) throw new Error("onlyTheTargetOpensTheCard");
  if (next === undefined) return;
  if (owned) asked = next ? "open" : "closed";
  else shows(next);
  if (owned && opened !== openedBefore) throw new Error("anOwnedCardMovesOnlyWithItsApp");
};

export const pressTarget = () => {
  focus = "target";
  ask("target-press");
};

export const pressControl = () => {
  if (!opened) return;
  focus = "card";
};

export const pressCard = () => {
  if (!opened) return;
  focus = "nowhere";
  ask("card-press");
};

export const pressOutside = () => {
  focus = "nowhere";
  if (opened) ask("outside-press");
};

export const pressEscape = () => {
  if (focus === "target" || focus === "card") ask("escape-inside");
  else if (opened) ask(focus === "nowhere" ? "escape-nowhere" : "escape-elsewhere");
};

export const goToTarget = () => {
  focus = "target";
};

export const goElsewhere = () => {
  focus = "elsewhere";
};

export const take = () => {
  if (asked === "none") return;
  shows(asked === "open");
  asked = "none";
};

export const refuse = () => {
  if (asked === "none") return;
  asked = "none";
};

export const write = () => {
  if (!owned || asked !== "none") return;
  shows(!opened);
};

export const onlyAnAppThatOwnsItIsAsked = () => asked === "none" || owned;

export const theFocusIsNeverInAClosedCard = () => focus !== "card" || opened;
