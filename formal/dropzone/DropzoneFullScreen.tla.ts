import {
  type DragSignal,
  type DragTargets,
  targetsAfter,
} from "#/packages/dropzone/src/internal-drag-targets.ts";

type Place = "page" | "overlay";

let entered: Place[] = [];
let active = true;
let shown = false;
let place: Place | "away" = "away";
let files = true;
let gone = false;
let heard = false;

const isInside = (target: Place) => !(gone && target === "page");

const take = (...signals: readonly DragSignal<Place>[]) => {
  entered = [...signals.reduce<DragTargets<Place>>(targetsAfter, entered)];
};

const show = () => {
  shown = active && entered.length > 0;
};

const enter = (target: Place) => {
  if (!active || !files) return;
  take({ type: "entered", target });
  heard = true;
};

const leave = (target: Place) => {
  if (active && isInside(target)) take({ type: "left", target, isInside });
};

const beAway = () => {
  place = "away";
  gone = false;
  heard = false;
  show();
};

const comeOver = (target: Place, withFiles: boolean) => {
  if (place !== "away") return;
  place = target;
  files = withFiles;
  gone = false;
  enter(target);
  show();
};

export const come = (target: Place) => comeOver(target, true);

export const text = (target: Place) => comeOver(target, false);

export const move = (target: Place) => {
  if (place === "away" || place === target || !isInside(target)) return;
  const from = place;
  enter(target);
  leave(from);
  place = target;
  show();
};

export const goAway = () => {
  if (place === "away" || !isInside(place)) return;
  leave(place);
  beAway();
};

export const release = () => {
  if (place === "away" || !isInside(place)) return;
  if (active) take({ type: "ended" });
  beAway();
};

export const removeUnderIt = () => {
  if (place !== "page" || gone) return;
  gone = true;
};

export const switchActive = () => {
  active = !active;
  take({ type: "ended" });
  heard = false;
  show();
};

export const itShowsExactlyWhileADragOfFilesItHeardIsOverThePage = () =>
  shown === (active && files && heard && place !== "away");

export const nothingIsHeldOnceTheDragIsGone = () => place !== "away" || entered.length === 0;

export const itHoldsAtMostTheTwoPlaces = () => entered.length <= 2;
