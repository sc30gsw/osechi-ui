import {
  awayOf,
  focusAfter,
  isLeaving,
  leaves,
  nothingLeaves,
  onlyCloses,
  type OpenRow,
  opensAt,
  returns,
} from "#/packages/core/src/swipe-row-states.ts";

type Row = "a" | "b";
type Held = "none" | Row;
type Place = "here" | "leaving" | "gone";
type Focus = "page" | "list" | "row a" | "row b" | "actions a" | "actions b";

let refuses!: boolean;
let held: Held = "none";
let placeA: Place = "here";
let placeB: Place = "here";
let focus: Focus = "page";
let asked: "nothing" | Held = "nothing";
let heard: "nothing" | "press" | "gone" = "nothing";

const away = { side: "end", toTheRight: false, isCovered: true } as const;

const placeOf = (row: Row) => (row === "a" ? placeA : placeB);

const put = (row: Row, place: Place) => {
  if (row === "a") placeA = place;
  else placeB = place;
};

const other = (row: Row): Row => (row === "a" ? "b" : "a");

const leavingRows = () => {
  const none = { open: null, leaving: nothingLeaves };
  const a = placeA === "leaving" ? leaves(none, "a", away) : none.leaving;
  return placeB === "leaving" ? leaves({ open: null, leaving: a }, "b", away) : a;
};

const rows = () => {
  const leaving = leavingRows();
  const asksFor: OpenRow | null =
    held === "none" || placeOf(held) === "gone" ? null : { key: held, side: "end" };
  return { open: opensAt({ open: null, leaving }, asksFor), leaving };
};

const shown = () => (rows().open === null ? "none" : held);

const isIn = (row: Row) => focus === `row ${row}` || focus === `actions ${row}`;

const hidesNoFocus = () => {
  if (focus === "actions a" && shown() !== "a") focus = "row a";
  if (focus === "actions b" && shown() !== "b") focus = "row b";
};

const begin = () => {
  asked = "nothing";
  heard = "nothing";
};

const ask = (next: Held) => {
  asked = next;
  if (!refuses) held = next;
  hidesNoFocus();
};

const pressesOutside = (row: Row) => {
  if (shown() === other(row)) ask("none");
};

const isThere = (row: Row) => placeOf(row) === "here";

const takesAway = (row: Row) => {
  const hadFocus = isIn(row);
  const after = focusAfter<Row>(["a", "b"], row).find((each) => placeOf(each) !== "gone");
  put(row, "gone");
  if (hadFocus) focus = after === undefined ? "list" : `row ${after}`;
  if (held === row) ask("none");
};

export const press = (row: Row) => {
  if (!isThere(row)) return;
  begin();
  const closesOnly = onlyCloses(rows(), row);
  if (closesOnly !== (shown() === row))
    throw new Error("onlyAPressOnTheOpenRowIsKeptFromItsContent");
  pressesOutside(row);
  if (closesOnly) ask("none");
  else heard = "press";
  if (!refuses && shown() !== "none") throw new Error("aPressOnARowLeavesNothingOpen");
};

export const pullOpen = (row: Row) => {
  if (!isThere(row)) return;
  begin();
  pressesOutside(row);
  if (shown() !== row) ask(row);
  if (!refuses && shown() !== row) throw new Error("aPullOpensTheRow");
};

export const pullShut = (row: Row) => {
  if (!isThere(row) || shown() !== row) return;
  begin();
  ask("none");
};

const leavesNow = (row: Row) => {
  const wasShown = shown() === row;
  put(row, "leaving");
  if (wasShown) ask("none");
  if (!isLeaving(rows(), row)) throw new Error("aRowThatIsToldToLeaveLeaves");
};

export const pullAllTheWay = (row: Row) => {
  if (!isThere(row)) return;
  begin();
  pressesOutside(row);
  leavesNow(row);
  if (awayOf(rows(), row)?.side !== away.side) throw new Error("aRowThatLeavesKeepsItsSide");
};

export const gapCloses = (row: Row, isKept: boolean) => {
  if (placeOf(row) !== "leaving") return;
  begin();
  heard = "gone";
  if (isKept) {
    put(row, Object.hasOwn(returns(rows(), row), row) ? "leaving" : "here");
    if (!isThere(row)) throw new Error("aRowThatTheAppKeepsComesBack");
  } else takesAway(row);
};

export const pressAction = (row: Row) => {
  if (!isThere(row) || shown() !== row) return;
  begin();
  ask("none");
};

export const pressActionThatRemoves = (row: Row) => {
  if (!isThere(row) || shown() !== row) return;
  begin();
  leavesNow(row);
};

export const arrowTowardTheActions = (row: Row) => {
  if (focus !== `row ${row}` || !isThere(row)) return;
  begin();
  if (shown() !== row) ask(row);
  if (shown() === row) focus = `actions ${row}`;
};

export const escape = (row: Row) => {
  if (!isIn(row) || shown() !== row) return;
  begin();
  focus = `row ${row}`;
  ask("none");
};

export const focusRow = (row: Row) => {
  if (!isThere(row) || isIn(row)) return;
  begin();
  focus = `row ${row}`;
};

export const leavePage = () => {
  if (focus === "page") return;
  begin();
  focus = "page";
};

export const appHolds = (next: Held) => {
  if (next === held) return;
  begin();
  held = next;
  hidesNoFocus();
};

export const appRemoves = (row: Row) => {
  if (placeOf(row) === "gone") return;
  begin();
  takesAway(row);
};

export const appBringsBack = (row: Row) => {
  if (placeOf(row) !== "gone") return;
  begin();
  put(row, "here");
};

export const appRemakes = (row: Row) => {
  if (placeOf(row) === "gone") return;
  begin();
  if (placeOf(row) === "leaving") {
    heard = "gone";
    put(row, "here");
  }
  if (isIn(row)) focus = `row ${row}`;
};

export const focusIsNeverOnARowThatIsGone = () =>
  (placeA !== "gone" || !isIn("a")) && (placeB !== "gone" || !isIn("b"));

export const focusIsNeverInHiddenActions = () =>
  (focus !== "actions a" || shown() === "a") && (focus !== "actions b" || shown() === "b");

export const aRowThatLeavesShowsNoActions = () =>
  (placeA !== "leaving" || shown() !== "a") && (placeB !== "leaving" || shown() !== "b");

export const anAppThatTakesEachRequestHoldsIt = () =>
  refuses || asked === "nothing" || held === asked;

export const aRowThatIsGoneOpensNothing = () =>
  heard !== "gone" || asked === "nothing" || asked === "none";
