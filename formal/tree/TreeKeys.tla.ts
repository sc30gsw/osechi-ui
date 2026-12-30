import {
  treeKeyStep,
  treeRangeStarts,
  type TreeRow,
  treeSelectionAfter,
  type TreeSelectionEvent,
} from "#/packages/core/src/tree-key-states.ts";

type Row = 1 | 2 | 3 | 4;
type Place = 0 | Row;
type Arrow = "ArrowUp" | "ArrowDown";
type Key = Arrow | "ArrowLeft" | "ArrowRight" | "Home" | "End" | "Enter" | "Space";

const none = 0;
const everyRow = [1, 2, 3, 4] as const;
const levels = { 1: 1, 2: 2, 3: 3, 4: 1 } as const;
const parents = { 1: 1, 2: 1, 3: 2, 4: 4 } as const;

let multiple!: boolean;
let expanded: [boolean, boolean] = [false, false];
let selected: [boolean, boolean, boolean, boolean] = [false, false, false, false];
let anchor: Place = none;
let focused: Row = 1;

const isBranch = (row: Row) => row <= 2;

const isOpen = (row: Row) => isBranch(row) && expanded[row - 1];

const isShown = (row: Row) => row === 1 || row === 4 || (expanded[0] && (row === 2 || expanded[1]));

const isSelected = (row: Row) => selected[row - 1];

const rowsShown = (): TreeRow[] =>
  everyRow.filter(isShown).map((row) => ({
    value: `${row}`,
    level: levels[row],
    hasChildren: isBranch(row),
    expanded: isOpen(row),
  }));

const placeOf = (value: string | null) => Number(value ?? none) as Place;

const open = (row: Row, isNowOpen: boolean) => {
  expanded = [row === 1 ? isNowOpen : expanded[0], row === 2 ? isNowOpen : expanded[1]];
};

const toggle = (row: Row) => {
  open(row, !isOpen(row));
};

const rowAfter = (key: Key): Row => {
  const isBelow = (row: Row) => isShown(row) && row > focused;
  switch (key) {
    case "ArrowDown":
      return everyRow.find(isBelow) ?? focused;
    case "ArrowUp":
      return everyRow.findLast((row) => isShown(row) && row < focused) ?? focused;
    case "ArrowRight":
      return isOpen(focused) ? (everyRow.find(isBelow) ?? focused) : focused;
    case "ArrowLeft":
      return isOpen(focused) ? focused : parents[focused];
    case "End":
      return 4;
    default:
      return 1;
  }
};

const isSelectionOf = (isIn: (row: Row) => boolean, start: Place, rule: string) => {
  if (anchor !== start || everyRow.some((row) => isSelected(row) !== isIn(row))) {
    throw new Error(rule);
  }
};

const select = (event: TreeSelectionEvent) => {
  const now = {
    selected: everyRow.filter(isSelected).map(String),
    anchor: anchor === none ? null : `${anchor}`,
  };
  const next = treeSelectionAfter(now, event, multiple);
  const isNext = (row: Row) => next.selected.includes(`${row}`);
  selected = [isNext(1), isNext(2), isNext(3), isNext(4)];
  anchor = placeOf(next.anchor);
};

const startsARange = (shiftKey: boolean) => {
  const start = anchor === none ? null : `${anchor}`;
  const starts = treeRangeStarts({ shiftKey }, { multiple, anchor: start });
  if (starts !== (shiftKey && multiple && anchor !== none)) {
    throw new Error("aRangeNeedsShiftAndAStart");
  }
  return starts;
};

const addToSelection = (row: Row, type: "select" | "toggle") => {
  const had = selected;
  select({ type, value: `${row}` });
  isSelectionOf(
    (each) => each === row || (multiple && had[each - 1]),
    row,
    "aSelectedNodeJoinsTheOthersOnlyWhenSeveralMay",
  );
};

const selectRangeTo = (row: Row) => {
  const had = anchor;
  select({ type: "range", value: `${row}`, order: rowsShown().map(({ value }) => value) });
  if (anchor !== had) throw new Error("aRangeKeepsItsAnchor");
  if (!isSelected(row)) throw new Error("aRangeHoldsTheNodeItReaches");
  const [first, last] = isShown(anchor || row)
    ? [Math.min(anchor || row, row), Math.max(anchor || row, row)]
    : [row, row];
  isSelectionOf(
    (each) => isShown(each) && each >= first && each <= last,
    had,
    "aRangeHoldsTheShownNodesFromItsStart",
  );
};

const activate = (row: Row) => {
  toggle(row);
  addToSelection(row, "select");
  focused = row;
};

const stepBy = (key: Key) => {
  const wanted = rowAfter(key);
  const turns =
    (key === "ArrowRight" && isBranch(focused) && !isOpen(focused)) ||
    (key === "ArrowLeft" && isOpen(focused));
  const shown = rowsShown();
  const at = shown.findIndex(({ value }) => value === `${focused}`);
  const step = treeKeyStep(key, shown, at);
  if ((typeof step === "string") !== turns || (turns && (step === "expand") === isOpen(focused))) {
    throw new Error("rightOpensAClosedNodeAndLeftClosesAnOpenOne");
  }
  if (typeof step === "string") {
    open(focused, step === "expand");
    return;
  }
  const row = step === undefined ? undefined : shown[step];
  focused = row === undefined ? focused : (Number(row.value) as Row);
  if (focused !== wanted) throw new Error("aKeyGoesToTheNodeItNames");
};

export const click = (row: Row) => {
  if (isShown(row) && !startsARange(false)) activate(row);
};

export const shiftClick = (row: Row) => {
  if (!isShown(row)) return;
  if (!startsARange(true)) {
    activate(row);
    return;
  }
  selectRangeTo(row);
  focused = row;
};

export const press = (key: Key) => {
  if (key === "Enter") {
    activate(focused);
    return;
  }
  const had = selected;
  if (key === "Space") toggle(focused);
  else stepBy(key);
  if (startsARange(false)) return;
  if (everyRow.some((row) => isSelected(row) !== had[row - 1])) {
    throw new Error("anArrowKeyAloneNeverSelects");
  }
};

export const shiftPress = (key: Arrow) => {
  const had = focused;
  stepBy(key);
  if (focused !== had && startsARange(true)) selectRangeTo(focused);
};

export const appDeselects = () => {
  if (!isSelected(focused)) return;
  const had = { selected, anchor };
  select({ type: "deselect", value: `${focused}` });
  isSelectionOf(
    (row) => row !== focused && had.selected[row - 1],
    had.anchor === focused ? none : had.anchor,
    "aDeselectedNodeLeavesTheOthers",
  );
};

export const appToggles = () => {
  if (!isSelected(focused)) {
    addToSelection(focused, "toggle");
    return;
  }
  const had = selected;
  select({ type: "toggle", value: `${focused}` });
  isSelectionOf(
    (row) => multiple && row !== focused && had[row - 1],
    none,
    "aSelectedNodeThatIsToggledLeavesTheOthers",
  );
};

export const appClears = () => {
  select({ type: "clear" });
  isSelectionOf(() => false, none, "aClearedSelectionIsEmpty");
};

export const focusRestsOnAShownNode = () => isShown(focused);

export const anArrowRightThenLeftComesBack = () => {
  const shown = rowsShown();
  return shown.every(
    (row, at) => !row.expanded || Number(shown[at + 1].value) === Number(row.value) + 1,
  );
};

export const oneSelectedAtMostUnlessMultiple = () =>
  multiple || selected.filter(Boolean).length <= 1;
