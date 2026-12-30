import {
  depthOf,
  dimFades,
  dimmedBy,
  hasOthers,
  isCovered,
  isHidden,
  sizedBy,
  stackAfter,
  type StackState,
} from "#/packages/core/src/modal-stack.ts";

type Modal = 0 | 1 | 2;
type Leaving = { modal: Modal; depth: number };

const modals: readonly Modal[] = [0, 1, 2];
const maxDepth = 1;

let stack: Modal[] = [];
let leaving: Leaving[] = [];
let lastOpen: Modal[] = [];
let covered = new Set<Modal>();
let hidden = new Set<Modal>();
let amongOthers = new Set<Modal>();
let fades = new Set<Modal>([0, 1, 2]);
let dims: Modal | "none" = "none";
let sizes: Modal | "none" = "none";

const idsOf = (list: readonly Modal[]) => list.map(String);

const modalOf = (id: string | undefined) => (id === undefined ? "none" : (Number(id) as Modal));

const become = (opened: readonly Modal[], left: Modal | "none") => {
  const before: StackState = {
    open: idsOf(stack),
    leaving: leaving.map(({ modal, depth }) => ({ id: String(modal), depth })),
    lastOpen: idsOf(lastOpen),
  };
  const present = [...stack, ...leaving.map(({ modal }) => modal)].filter((each) => each !== left);
  const next = stackAfter(before, {
    opened: idsOf(modals.filter((modal) => opened.includes(modal))),
    present: idsOf(present),
  });
  stack = next.open.map((id) => Number(id) as Modal);
  leaving = next.leaving.map(({ id, depth }) => ({ modal: Number(id) as Modal, depth }));
  lastOpen = next.lastOpen.map((id) => Number(id) as Modal);
  covered = new Set(modals.filter((modal) => isCovered(next, String(modal))));
  hidden = new Set(modals.filter((modal) => isHidden(next, String(modal), maxDepth)));
  amongOthers = new Set(modals.filter((modal) => hasOthers(next, String(modal))));
  fades = new Set(modals.filter((modal) => dimFades(next, String(modal))));
  if (!next.open.every((id, at) => depthOf(next, id) === next.open.length - 1 - at))
    throw new Error("theDepthOfAnOpenModalCountsTheOnesOverIt");
  dims = modalOf(dimmedBy(next));
  sizes = modalOf(sizedBy(next));
};

const holds = (list: readonly Modal[]) =>
  stack.length === list.length && list.every((modal, at) => stack[at] === modal);

const leavesAt = (modal: Modal, depth: number) =>
  leaving.some((each) => each.modal === modal && each.depth === depth);

const closeAllBut = (kept: readonly Modal[]) => {
  const before = stack;
  const earlier = leaving;
  become(kept, "none");
  if (!holds(kept)) throw new Error("aCloseLeavesTheOthersInTheirOrder");
  const closed = before.filter((modal) => !kept.includes(modal));
  if (!closed.every((modal) => leavesAt(modal, before.length - 1 - before.indexOf(modal))))
    throw new Error("aModalLeavesFromTheDepthItHad");
  if (!earlier.every(({ modal }, at) => leaving[at].modal === modal))
    throw new Error("aModalLeavesAfterTheOnesAlreadyLeaving");
};

export const open = (modal: Modal) => {
  const expected = stack.includes(modal) ? stack : [...stack, modal];
  become(expected, "none");
  if (!holds(expected)) throw new Error("aNewModalGoesOnTopAndAnOpenOneKeepsItsPlace");
};

export const close = (modal: Modal) => closeAllBut(stack.filter((each) => each !== modal));

export const escape = () => {
  if (stack.length > 0) closeAllBut(stack.slice(0, -1));
};

export const closeAll = () => closeAllBut([]);

/** @fair */
export const exitEnds = () => {
  if (leaving.length === 0) return;
  const [{ modal }, ...others] = leaving;
  become(stack, modal);
  if (leaving.length !== others.length || leaving.some((each) => each.modal === modal))
    throw new Error("anExitThatEndsTakesOutThatModal");
};

const isLeaving = (modal: Modal) => leaving.some((each) => each.modal === modal);

export const eachModalIsInOnePlace = () =>
  new Set([...stack, ...leaving.map(({ modal }) => modal)]).size === stack.length + leaving.length;

export const anOpenModalIsCoveredByThoseOverIt = () =>
  stack.every((modal, at) => {
    const over = stack.length - 1 - at;
    return covered.has(modal) === over > 0 && hidden.has(modal) === over > maxDepth;
  });

export const aLeavingModalKeepsItsCover = () =>
  leaving.every(
    ({ modal, depth }) =>
      covered.has(modal) === depth > 0 && hidden.has(modal) === depth > maxDepth,
  );

export const onlyAShownModalIsCovered = () =>
  modals.every((modal) => stack.includes(modal) || isLeaving(modal) || !covered.has(modal));

export const theLowestOpenModalDims = () => stack.length === 0 || dims === stack[0];

export const theTopSizesTheCards = () => stack.length === 0 || sizes === stack[stack.length - 1];

export const anEmptyStackHasNeither = () =>
  stack.length + leaving.length > 0 || (dims === "none" && sizes === "none");

export const theDimLayerFadesOnlyWithTheFirstAndTheLast = () =>
  modals.every(
    (modal) =>
      fades.has(modal) ===
      (stack.length === 0 || (stack.length === 1 && stack[0] === modal && leaving.length === 0)),
  );

export const aModalIsAmongOthersWhileAnotherIsShown = () =>
  modals.every(
    (modal) =>
      amongOthers.has(modal) ===
      modals.some((each) => each !== modal && (stack.includes(each) || isLeaving(each))),
  );

type Before = { stack: Modal[]; dims: Modal | "none"; sizes: Modal | "none" };

/** @always */
export const theLastOnesLeaveUnderTheSameDimLayerAndSize = (before: Before) =>
  stack.length > 0 || leaving.length === 0 || (dims === before.dims && sizes === before.sizes);
