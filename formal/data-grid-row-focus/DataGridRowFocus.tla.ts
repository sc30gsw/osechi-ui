type Row = 1 | 2 | 3 | 4;
type Place = 0 | Row;
type Key = "ArrowDown" | "ArrowUp" | "Home" | "End";

const none = 0;
const everyRow = [1, 2, 3, 4] as const;

let shown!: [boolean, boolean, boolean, boolean];
let held: Place = none;
let focus: Place = none;
let tabStop!: Place;

const isShown = (row: Place) => row !== none && shown[row - 1];

const rowsShown = () => everyRow.filter((row) => shown[row - 1]);

const stopOf = (last: Place): Place => (isShown(last) ? last : (rowsShown()[0] ?? none));

if (tabStop !== stopOf(none)) process.exit();

const focusGoesTo = (row: Place) => {
  focus = row;
  held = row;
  tabStop = stopOf(row);
};

const rowAfter = (key: Key): Place => {
  const rows = rowsShown();
  switch (key) {
    case "ArrowDown":
      return rows.find((row) => row > focus) ?? focus;
    case "ArrowUp":
      return rows.findLast((row) => row < focus) ?? focus;
    case "Home":
      return rows[0];
    case "End":
      return rows[rows.length - 1];
  }
};

export const press = (key: Key | "Escape") => {
  if (focus === none) return;
  if (key === "Escape") {
    focus = none;
    return;
  }
  focusGoesTo(rowAfter(key));
  if (!isShown(focus)) throw new Error("aKeyKeepsFocusInTheRows");
};

export const focusOn = (row: Row) => {
  if (isShown(row) && row !== focus) focusGoesTo(row);
};

const show = (isRowShown: (row: Row) => boolean) => {
  const had = focus;
  shown = [isRowShown(1), isRowShown(2), isRowShown(3), isRowShown(4)];
  if (!isShown(focus)) focus = none;
  tabStop = stopOf(held);
  if (focus !== had && isShown(had)) throw new Error("focusLeavesOnlyWithEscapeOrItsRow");
};

export const comeOrGo = (changed: Row) => {
  show((row) => shown[row - 1] !== (row === changed));
};

export const turnPage = () => {
  show((row) => !shown[row - 1]);
};

export const aGridWithRowsHasATabStop = () =>
  rowsShown().length === 0 ? tabStop === none : isShown(tabStop);

export const theRowWithFocusIsTheTabStop = () => focus === none || tabStop === focus;

export const tabGoesBackToTheRowThatHadFocus = () => !isShown(held) || tabStop === held;
