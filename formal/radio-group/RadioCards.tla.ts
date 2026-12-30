import { TLA } from "tla";
import { tabStopOf } from "#/packages/core/src/radio-group-states.ts";
import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";

type Card = "a" | "b" | "c";
type Choice = Card | "none";

const cards: readonly Card[] = ["a", "b", "c"];

let value!: Choice;
let off!: { a: boolean; b: boolean; c: boolean };
let focus: Choice = "none";

const isEnabled = (card: Choice) => card !== "none" && !off[card];

const stopNow = (): Choice => {
  const stop = tabStopOf(
    cards.map((card) => ({ card, checked: card === value, disabled: off[card] })),
  );
  return stop === undefined ? "none" : stop.card;
};

const beside = (from: Card, by: 1 | -1): Choice =>
  [1, 2, 3]
    .map((steps) => cards[(cards.indexOf(from) + by * steps + 6) % 3])
    .find((card) => isEnabled(card)) ?? "none";

const goTo = (way: "next" | "previous") => {
  if (focus === "none") return;
  const from = focus;
  const step = stepPastDisabled(
    cards.map((card) => off[card]),
    cards.indexOf(from),
    way === "next" ? "ArrowDown" : "ArrowUp",
    { vertical: true, rightToLeft: false, loop: true },
    "everyMove",
  );
  if (!step.handled) throw new Error("theGroupAnswersEachArrow");
  focus = cards[step.to];
  if (focus !== beside(from, way === "next" ? 1 : -1)) {
    throw new Error("anArrowGoesToTheNextEnabledCard");
  }
};

export const write = (next: Choice) => {
  if (value === next) return;
  value = next;
};

const switched = (card: Card) => ({
  a: card === "a" ? !off.a : off.a,
  b: card === "b" ? !off.b : off.b,
  c: card === "c" ? !off.c : off.c,
});

export const switchCard = (card: Card) => {
  if (focus === card) return;
  off = switched(card);
};

export const tab = () => {
  if (focus !== "none" || stopNow() === "none") return;
  focus = stopNow();
};

export const leave = () => {
  if (focus === "none") return;
  focus = "none";
};

export const take = (way: "next" | "previous") => {
  if (focus === "none") return;
  goTo(way);
  value = focus;
  if (stopNow() !== focus) throw new Error("anArrowChoosesTheCardItFocuses");
};

export const refuse = (way: "next" | "previous") => goTo(way);

export const tabReachesTheGroupWhileACardIsEnabled = () =>
  (stopNow() === "none") === !cards.some(isEnabled);

export const theChosenCardIsTheTabStop = () => !isEnabled(value) || stopNow() === value;

export const withNoneChosenTheFirstEnabledCardIsTheTabStop = () =>
  isEnabled(value) || stopNow() === (cards.find(isEnabled) ?? "none");

export const theFocusIsNeverOnADisabledCard = () => focus === "none" || isEnabled(focus);

type Before = { value: Choice; focus: Choice };

export const aPassOfTheFocusChoosesNothing = TLA.always(
  (before: Before) => (before.focus === "none") === (focus === "none") || value === before.value,
);
