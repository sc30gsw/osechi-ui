import { pageAfterAChange } from "#/packages/data-grid/src/internal-page-decisions.ts";

type Rows = 0 | 1 | 2 | 3 | 4 | 5;
type Size = 2 | 3;

let startsAgain!: boolean;
let rows!: Rows;
let size: Size = 2;
let page = 0;

const pageCount = () => Math.ceil(rows / size);

const settle = (wanted: number, isChanged: boolean) =>
  pageAfterAChange(wanted, {
    pageCount: pageCount(),
    startsAgain: isChanged && startsAgain,
  });

const goTo = (wanted: number) => {
  if (rows === 0) return;
  page = settle(wanted, false);
  if (page !== wanted && page !== pageCount() - 1) throw new Error("aStepGoesToThePageOrTheLast");
};

export const next = () => goTo(page + 1);

export const previous = () => {
  if (page > 0) goTo(page - 1);
};

const change = (rowsNow: Rows) => {
  const before = page;
  rows = rowsNow;
  page = settle(page, true);
  if (startsAgain && page !== 0) throw new Error("aChangeOfTheRowsStartsAgain");
  if (!startsAgain && before * size < rows && page !== before) {
    throw new Error("aPageThatStillHasRowsStays");
  }
  if (!startsAgain && rows === 0 && page !== before) {
    throw new Error("aPageStaysWhileThereAreNoRows");
  }
  if (!startsAgain && rows > 0 && before * size >= rows && page !== pageCount() - 1) {
    throw new Error("aPageThatHasGoneGivesTheLast");
  }
};

export const addARow = () => {
  if (rows < 5) change((rows + 1) as Rows);
};

export const removeARow = () => {
  if (rows > 0) change((rows - 1) as Rows);
};

export const removeEveryRow = () => {
  if (rows > 0) change(0);
};

export const sort = () => {
  if (rows > 1) change(rows);
};

export const resize = () => {
  if (rows === 0) return;
  const first = page * size;
  size = size === 2 ? 3 : 2;
  page = settle(Math.floor(first / size), false);
  if (first < page * size || first >= (page + 1) * size) {
    throw new Error("aNewSizeKeepsTheFirstRowInView");
  }
};

export const aPageShowsARowWhileThereAreAny = () => page >= 0 && (rows === 0 || page * size < rows);
