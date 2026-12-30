import { TLA } from "tla";
import {
  cellAfter,
  cellBefore,
  focusMoved,
  focusWithin,
  neverFocused,
} from "#/packages/core/src/pin-focus-states.ts";

type Place = 0 | 1 | 2;
type Length = 1 | 2 | 3;

let length: Length = 3;
let shown = true;
let now = neverFocused.now;
let last = neverFocused.last;
let inPage = -1;

const hold = (next: { now: number; last: number }) => {
  now = next.now;
  last = next.last;
};

const moveInPage = (to: number) => {
  inPage = to;
  if (shown) hold(focusMoved({ now, last }, to));
};

const go = (to: number) => {
  if (shown && to >= 0 && to < length) moveInPage(to);
};

export const press = (place: Place) => {
  if (place < length) moveInPage(place);
};

export const focus = (place: Place) => go(place);

export const focusNext = () => {
  const from = last;
  go(cellAfter({ now, last }));
  if (shown && from < length - 1 && now !== from + 1) throw new Error("nextIsTheCellAfter");
};

export const focusPrevious = () => {
  const from = last;
  go(cellBefore({ now, last }, length));
  if (!shown || from === 0) return;
  const before = from === -1 || from >= length ? length - 1 : from - 1;
  if (now !== before) throw new Error("previousIsTheNearestCellBefore");
};

export const blur = () => {
  if (inPage !== -1) moveInPage(-1);
};

export const resize = (to: Length) => {
  length = to;
  if (inPage >= length) inPage = -1;
  if (shown) hold(focusWithin({ now, last }, length));
};

export const connect = () => {
  shown = !shown;
  hold(shown ? focusMoved({ now, last }, inPage) : focusWithin({ now, last }, 0));
};

export const theFocusIsTheOneOfThePage = () => now === (shown ? inPage : -1);

export const theFocusIsOnACell = () => inPage < length;

export const theCellWithTheFocusIsTheLastOne = () => now === -1 || now === last;

type Before = { length: number; shown: boolean; now: number; last: number; inPage: number };

export const theLastCellIsNeverForgotten = TLA.always(
  (before: Before) => before.last === -1 || last !== -1,
);

export const onlyAFocusedCellBecomesTheLast = TLA.always(
  (before: Before) => last === before.last || now === last,
);
