import {
  firstEnabled,
  moveOf,
  settledIndex,
  targetOf,
} from "#/packages/primitives/src/internal-roving-decisions.ts";

type Place = 0 | 1 | 2 | 3;
type Total = Place | 4;
type Disabled = [boolean, boolean, boolean, boolean];
type ListMove = "next" | "previous";
type GridMove = "nextInRow" | "previousInRow" | "below" | "above" | "firstInRow" | "lastInRow";
type Move = ListMove | GridMove | "first" | "last";

const none = -1;
const columns = 2;

let group!: "loops" | "ends" | "grid";
let changes!: boolean;
let total!: Total;
let disabled!: Disabled;
let active!: Place;
let focus: Place | -1 = none;
let asked: Place | -1 = none;

const enabled = () => [0, 1, 2, 3].filter((place) => place < total && !disabled[place]);

const firstOf = (places: readonly number[], otherwise: number) =>
  places.length === 0 ? otherwise : places[0];

const lastOf = (places: readonly number[], otherwise: number) =>
  places.length === 0 ? otherwise : places[places.length - 1];

if (active !== firstOf(enabled(), 0)) process.exit();

const itemsNow = () => ({ total, isDisabled: (index: number) => disabled[index] });

const layoutNow = () =>
  ({
    orientation: "horizontal",
    direction: "ltr",
    loop: group === "loops",
    columns: group === "grid" ? columns : 0,
  }) as const;

const rowOf = (place: number) => Math.floor(place / columns);

const listTarget = (move: ListMove, from: number) => {
  const after = enabled().filter((place) => place > from);
  const before = enabled().filter((place) => place < from);
  const loops = group === "loops";
  return move === "next"
    ? firstOf(after, loops ? firstOf(before, from) : from)
    : lastOf(before, loops ? lastOf(after, from) : from);
};

const gridTarget = (move: GridMove, from: number) => {
  const row = enabled().filter((place) => rowOf(place) === rowOf(from));
  const column = enabled().filter((place) => place % columns === from % columns);
  if (move === "firstInRow") return firstOf(row, from);
  if (move === "lastInRow") return lastOf(row, from);
  if (move === "nextInRow" || move === "below") {
    const line = move === "below" ? column : row;
    return firstOf(
      line.filter((place) => place > from),
      from,
    );
  }
  const line = move === "above" ? column : row;
  return lastOf(
    line.filter((place) => place < from),
    from,
  );
};

const expectedTarget = (move: Move, from: number) => {
  if (move === "first") return firstOf(enabled(), 0);
  if (move === "last") return lastOf(enabled(), 0);
  return move === "next" || move === "previous" ? listTarget(move, from) : gridTarget(move, from);
};

const expectedStop = (index: number) => {
  if (total === 0) return index;
  if (index >= total) return lastOf(enabled(), 0);
  return disabled[index] ? firstOf(enabled(), 0) : index;
};

const settle = (index: number) => {
  const stop = settledIndex(index, itemsNow());
  if (stop !== expectedStop(index)) throw new Error("theTabStopSettlesOnAnItemThatServes");
  active = stop as Place;
};

const ask = (index: Place) => {
  asked = index === active ? none : index;
  if (index !== active) settle(index);
};

const keyOf = (move: Move) => {
  if (move === "first" || move === "firstInRow") return "Home";
  if (move === "last" || move === "lastInRow") return "End";
  if (move === "next" || move === "nextInRow") return "ArrowRight";
  if (move === "below") return "ArrowDown";
  return move === "above" ? "ArrowUp" : "ArrowLeft";
};

const isInLayout = (move: Move) =>
  move === "first" ||
  move === "last" ||
  (group === "grid") !== (move === "next" || move === "previous");

export const press = (move: Move) => {
  if (focus === none || !isInLayout(move)) return;
  const ctrlKey = group === "grid" && (move === "first" || move === "last");
  if (moveOf({ key: keyOf(move), ctrlKey }, layoutNow()) !== move) {
    throw new Error("eachKeyAsksForItsMove");
  }
  const target = targetOf(move, focus, itemsNow(), layoutNow());
  if (target !== expectedTarget(move, focus)) throw new Error("aKeyGoesToTheNearestItemOfItsMove");
  if (target === focus) {
    asked = none;
    return;
  }
  ask(target as Place);
  focus = target as Place;
  if (active !== target || (enabled().length > 0 && !enabled().includes(target))) {
    throw new Error("aKeyThatMovesFocusMovesTheTabStopWithIt");
  }
};

export const focusOn = (place: Place) => {
  if (place >= total || focus === place) return;
  focus = place;
  asked = none;
};

export const click = (place: Place) => {
  if (place >= total) return;
  focus = place;
  ask(place);
};

export const setTotal = (count: Total) => {
  if (!changes || count === total) return;
  total = count;
  settle(active);
  if (focus >= count) focus = none;
  asked = none;
};

export const switchItem = (place: Place) => {
  if (!changes) return;
  disabled = disabled.with(place, !disabled[place]) as Disabled;
  settle(active);
  asked = none;
};

export const tabReachesAnEnabledItem = () => enabled().length === 0 || enabled().includes(active);

export const aGroupStartsAtItsFirstEnabledItem = () =>
  firstEnabled(itemsNow()) === firstOf(enabled(), 0);

export const aGroupWithItemsHasATabStop = () => total === 0 || active < total;

export const nextAndPreviousUndoEachOtherInALoop = () =>
  group !== "loops" ||
  enabled().every((place) => {
    const next = targetOf("next", place, itemsNow(), layoutNow());
    return targetOf("previous", next, itemsNow(), layoutNow()) === place;
  });

type Before = { total: Total; active: Place; focus: Place | -1; disabled: Disabled };

const itemsChanged = (before: Before) =>
  before.total !== total || before.disabled.some((off, place) => off !== disabled[place]);

/** @always */
export const aKeyOrAClickThatAsksMovesFocusThere = (before: Before) =>
  asked === none || (focus === asked && !itemsChanged(before));

/** @always */
export const aChangeOfTheItemsLeavesFocusOnAnItemThatStays = (before: Before) =>
  !itemsChanged(before) || before.focus >= total || before.focus === focus;

/** @always */
export const aTabStopThatStillServesStays = (before: Before) =>
  !itemsChanged(before) || !enabled().includes(before.active) || before.active === active;
