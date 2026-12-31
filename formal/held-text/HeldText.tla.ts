import { TLA } from "tla";
import { type Hearing, lookAfter, textToShow } from "#/packages/core/src/held-text-states.ts";

type Text = "a" | "b";

let page: "live" | "left" = "live";
let hears!: "input" | "change";
let held!: Text | "none";
let shows!: Text;
let composing = false;
let owedNow = false;
let owedLater = false;

const textHeld = () => (held === "none" ? undefined : held);

if (shows !== (textHeld() ?? "a")) process.exit();

const isFree = () => page === "live" && !owedNow;

const owe = (heard: Hearing) => {
  const look = lookAfter(heard, {
    composing,
    looksAfterEdits: hears === "input",
    unfinished: false,
  });
  owedNow = owedNow || look === "now";
  owedLater = owedLater || look === "later";
};

const typeInto = (text: Text, isTaken: boolean) => {
  if (!isFree() || shows === text) return;
  const before = owedLater;
  shows = text;
  if (isTaken) held = text;
  owe("input");
  if (owedNow !== (hears === "input" && !composing) || owedLater !== before) {
    throw new Error("onlyAnEditTheAppHearsOwesALookAtOnce");
  }
};

export const take = (text: Text) => {
  if (hears !== "input") return;
  typeInto(text, true);
};

export const refuse = (text: Text) => typeInto(text, false);

const commit = () => {
  const before = owedLater;
  owe("change");
  if (owedNow || owedLater !== (before || !composing)) {
    throw new Error("aCommitOwesALookLaterUnlessItComposes");
  }
};

export const commitTaken = () => {
  if (!isFree() || hears !== "change" || held === shows) return;
  held = shows;
  commit();
};

export const commitRefused = () => {
  if (!isFree()) return;
  commit();
};

export const startComposing = () => {
  if (!isFree() || composing) return;
  composing = true;
};

export const endComposing = () => {
  if (!isFree() || !composing) return;
  const before = owedLater;
  composing = false;
  owe("compositionend");
  if (owedNow || owedLater !== (before || hears === "input")) {
    throw new Error("theEndOfACompositionOwesALookLaterWhereTheAppHearsEdits");
  }
};

const lookAtTheField = () => {
  const before = shows;
  if (!composing) shows = textToShow(textHeld(), shows) as Text;
  if (shows !== (composing || held === "none" ? before : held)) {
    throw new Error("aLookShowsTheHeldTextAndLeavesTheRest");
  }
};

export const look = () => {
  if (!owedNow) return;
  owedNow = false;
  lookAtTheField();
};
TLA.fair(look);

export const lookLater = () => {
  if (!isFree() || !owedLater) return;
  owedLater = false;
  lookAtTheField();
};
TLA.strongFair(lookLater);

export const write = (text: Text) => {
  if (owedNow || held === text) return;
  held = text;
  if (page === "live") shows = text;
};

export const leave = () => {
  if (!isFree()) return;
  page = "left";
  composing = false;
  owedLater = false;
};

export const aFieldAtRestShowsTheHeldText = () =>
  page === "left" ||
  hears === "change" ||
  held === "none" ||
  composing ||
  owedNow ||
  owedLater ||
  shows === held;

export const aFieldThatLeftOwesNothing = () => page === "live" || (!owedNow && !owedLater);

type Before = { page: "live" | "left"; shows: Text };

export const aFieldThatLeftIsNotWritten = TLA.always(
  (before: Before) => before.page === "live" || shows === before.shows,
);

const noLookIsOwedNow = () => !owedNow;

export const aLookOwedNowComes = TLA.leadsTo(() => !noLookIsOwedNow(), noLookIsOwedNow);

const noLookIsOwedLater = () => !owedLater;

export const aLookOwedLaterComes = TLA.leadsTo(() => !noLookIsOwedLater(), noLookIsOwedLater);
