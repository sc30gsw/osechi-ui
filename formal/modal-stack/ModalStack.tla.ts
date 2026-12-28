import { isCovered, stackAfter, type StackChange, topOf } from "#/packages/core/src/modal-stack.ts";

type Modal = 0 | 1 | 2;

const modals: readonly Modal[] = [0, 1, 2];

let stack: Modal[] = [];
let covered = new Set<Modal>();

const idsOf = (list: readonly Modal[]) => list.map(String);

const become = (change: StackChange) => {
  const ids = stackAfter(idsOf(stack), change);
  stack = ids.map((id) => Number(id) as Modal);
  covered = new Set(modals.filter((modal) => isCovered(ids, String(modal))));
};

const holds = (list: readonly Modal[]) =>
  stack.length === list.length && list.every((modal, at) => stack[at] === modal);

const closeOne = (id: string, others: readonly Modal[]) => {
  become({ closes: id });
  if (!holds(others)) throw new Error("aCloseLeavesTheOthersInTheirOrder");
};

export const open = (modal: Modal) => {
  const expected = stack.includes(modal) ? stack : [...stack, modal];
  become({ opens: String(modal) });
  if (!holds(expected)) throw new Error("aNewModalGoesOnTopAndAnOpenOneKeepsItsPlace");
};

export const close = (modal: Modal) =>
  closeOne(
    String(modal),
    stack.filter((each) => each !== modal),
  );

export const escape = () => {
  const top = topOf(idsOf(stack));
  if (top === undefined) return;
  closeOne(top, stack.slice(0, -1));
};

export const closeAll = () => {
  become({ closesAll: true });
  if (!holds([])) throw new Error("closeAllClosesEveryModal");
};

export const eachModalStacksOnce = () => new Set(stack).size === stack.length;

export const onlyTheTopIsUncovered = () =>
  stack.every((modal, at) => covered.has(modal) === at < stack.length - 1);

export const onlyAnOpenModalIsCovered = () =>
  modals.every((modal) => !covered.has(modal) || stack.includes(modal));

export const anOpenStackHasATop = () => stack.length === 0 || topOf(idsOf(stack)) !== undefined;

export const aLoneModalIsNeverCovered = () => stack.length > 1 || covered.size === 0;
