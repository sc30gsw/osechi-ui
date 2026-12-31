import { TLA } from "tla";
import {
  abandonClose,
  afterOpen,
  askClose,
  type Close,
  finishClose,
  type ModalsState,
} from "#/packages/modals/src/internal-order.ts";

type Modal = 0 | 1 | 2;
type Asked = Modal | typeof all;
type Running = Asked | typeof none;
type Entry = { readonly id: string };

const none = -1;
const all = 3;

let modals: Modal[] = [];
let shown: Modal | -1 = none;
let running: Running = none;
let called: Modal[] = [];

const entryOf = (modal: number): Entry => ({ id: String(modal) });

const modalOf = ({ id }: Entry) => Number(id) as Modal;

const closeOf = (asked: Asked): Close =>
  asked === all ? { closesAll: true } : { closes: String(asked) };

const stateNow = (): ModalsState<Entry> => ({
  modals: modals.map(entryOf),
  shown: shown === none ? undefined : entryOf(shown),
  running: running === none ? undefined : closeOf(running),
});

const runningIn = (close: Close | undefined) => {
  if (close === undefined) return none;
  return "closesAll" in close ? all : (Number(close.closes) as Modal);
};

const become = (next: ModalsState<Entry>, calls: readonly Entry[] = []) => {
  modals = next.modals.map(modalOf);
  shown = next.shown === undefined ? none : modalOf(next.shown);
  running = runningIn(next.running);
  called = calls.map(modalOf);
};

const isList = (list: readonly Modal[], expected: readonly Modal[]) =>
  list.length === expected.length && expected.every((modal, at) => list[at] === modal);

const without = (close: Asked) => (close === all ? [] : modals.filter((each) => each !== close));

const isRunning = () => running !== none;

const ask = (close: Asked) => {
  const left = without(close);
  const before = { modals, running };
  const named = close === all ? modals.toReversed() : modals.filter((each) => each === close);
  const { state, calls } = askClose(stateNow(), closeOf(close));
  become(state, calls);
  if (before.running !== none) {
    if (!isList(modals, left)) throw new Error("aCloseWhileAHandlerRunsTakesOutWhatItNames");
    if (running !== before.running) throw new Error("aHandlerRunsOnThroughAnotherClose");
    return;
  }
  if (!isList(modals, before.modals)) throw new Error("aCallComesBeforeItsClose");
  if (!isList(called, named)) throw new Error("aCloseCallsWhatItNamesFromTheTop");
  if (running !== (named.length === 0 ? none : close)) {
    throw new Error("aCloseRunsWhileItCallsAHandler");
  }
};

export const open = (modal: Modal) => {
  const expected = modals.includes(modal) ? modals : [...modals, modal];
  const before = running;
  become(afterOpen(stateNow(), entryOf(modal)));
  if (!isList(modals, expected)) throw new Error("aModalOpenAgainKeepsItsPlace");
  if (running !== before) throw new Error("anOpenLeavesTheRunningClose");
};

export const close = (modal: Modal) => ask(modal);

export const closeAll = () => ask(all);

export const finish = () => {
  if (running === none) return;
  const left = without(running);
  become(finishClose(stateNow()));
  if (!isList(modals, left)) throw new Error("aFinishedCloseTakesOutWhatItNamed");
  if (isRunning()) throw new Error("aFinishedCloseIsOver");
};

export const fail = () => {
  if (running === none) return;
  const before = modals;
  become(abandonClose(stateNow()));
  if (!isList(modals, before) || isRunning()) {
    throw new Error("aHandlerThatThrowsLeavesTheModalsOpen");
  }
};

export const eachModalIsListedOnce = () => new Set(modals).size === modals.length;

export const theShownModalIsTheTop = () => modals.length === 0 || shown === modals.at(-1);

export const onlyOpenModalsAreCalled = () => called.every((modal) => modals.includes(modal));

type Before = { shown: Modal | -1; running: Running };

export const theLastModalStaysShown = TLA.always(
  (before: Before) => modals.length > 0 || shown === before.shown,
);

export const aHandlerStartsNoOtherHandler = TLA.always(
  (before: Before) => before.running === none || called.length === 0,
);
