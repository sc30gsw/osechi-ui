type Row = 1 | 2 | 3 | 4;
type Place = 0 | Row;
type Order = "1234" | "4213" | "134";
type Rows = [boolean, boolean, boolean, boolean];

const none = 0;
const everyRow = [1, 2, 3, 4] as const;
const rowsOf = { "1234": [1, 2, 3, 4], "4213": [4, 2, 1, 3], "134": [1, 3, 4] } as const;

let order: Order = "1234";
let takesSecondRow!: boolean;
let several!: boolean;
let selected: Rows = [false, false, false, false];
let anchor: Place = none;

const placeOf = (row: Place) => rowsOf[order].findIndex((shown) => shown === row);

const isShown = (row: Place) => placeOf(row) !== -1;

const isSelected = (row: Row) => selected[row - 1];

const canSelect = (row: Row) => takesSecondRow || row !== 2;

const canPress = (row: Row) => isShown(row) && canSelect(row);

const select = (is: (row: Row) => boolean) => {
  selected = [is(1), is(2), is(3), is(4)];
};

const turn = (on: boolean, takes: (row: Row) => boolean) => {
  select((row) => (takes(row) ? on : isSelected(row)));
};

const isBetween = (row: Row, one: Row, other: Row) => {
  const places = [placeOf(one), placeOf(other)];
  return isShown(row) && Math.min(...places) <= placeOf(row) && placeOf(row) <= Math.max(...places);
};

const startOfRange = (pressed: Row): Row => {
  if (anchor !== none && isShown(anchor)) return anchor;
  return everyRow.findLast((row) => isSelected(row) && isShown(row)) ?? pressed;
};

export const press = (row: Row) => {
  if (!canPress(row) || (!several && isSelected(row))) return;
  if (several) turn(!isSelected(row), (each) => each === row);
  else select((each) => each === row);
  anchor = row;
};

export const shiftPress = (row: Row) => {
  if (!canPress(row) || !several) return;
  const had = anchor;
  const before = selected;
  const start = startOfRange(row);
  turn(!isSelected(row), (each) => isBetween(each, start, row) && canSelect(each));
  anchor = start;
  if (
    !isShown(anchor) ||
    everyRow.some((each) => isSelected(each) !== before[each - 1] && !isBetween(each, start, row))
  )
    throw new Error("aRangeLeavesTheRowsOutsideIt");
  if (isShown(had) && anchor !== had) throw new Error("aRangeKeepsItsStart");
};

export const clickRow = (row: Row) => {
  if (!canPress(row)) return;
  select((each) => each === row);
  anchor = row;
  if (selected.filter(Boolean).length !== 1) throw new Error("aClickLeavesOneRow");
};

export const pressAll = () => {
  if (!several) return;
  const isEveryOneSelected = everyRow.every((row) => !canPress(row) || isSelected(row));
  turn(!isEveryOneSelected, canPress);
  anchor = none;
};

export const show = (next: Order) => {
  if (next === order) return;
  const before = selected;
  order = next;
  if (everyRow.some((row) => isSelected(row) !== before[row - 1]))
    throw new Error("showingOtherRowsKeepsTheSelection");
};

export const aRowThatCannotBeSelectedNeverIs = () =>
  everyRow.every((row) => canSelect(row) || !isSelected(row));

export const oneRowAtMostWithoutSeveral = () => several || selected.filter(Boolean).length <= 1;
