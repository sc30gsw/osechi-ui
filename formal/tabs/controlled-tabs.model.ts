import {
  destinationOf,
  isEnabled,
  isPress,
  type Key,
  type RovingList,
} from "#/formal/tabs/roving-list.ts";
import { type Size, type Tab, tabAt } from "#/formal/tabs/tab.ts";

let size!: Size;
let follows!: boolean;
let refused!: Tab | null;
let value!: Tab | null;
let focused: Tab | null = null;
let asked: Tab | undefined = undefined;
let stop!: Tab;

function list(): RovingList {
  return {
    size,
    disabled: new Set<number>(),
    vertical: false,
    rightToLeft: false,
    loop: true,
    selectsOnMove: true,
    deselects: false,
  };
}

function stopOnTheValue() {
  stop = value ?? tabAt(0);
}

function ask(tab: Tab) {
  if (tab !== value) asked = tab;
}

function pressOn(tab: Tab) {
  if (tab !== refused) ask(tab);
}

/** @initially */
export const isAControlledList = () =>
  (refused === null || refused < size) &&
  (value === null || isEnabled(list(), value)) &&
  stop === (value ?? 0);

export const click = (tab: Tab) => {
  if (asked !== undefined || !isEnabled(list(), tab)) return;
  if (tab !== focused) stopOnTheValue();
  focused = tab;
  pressOn(tab);
};

export const press = (key: Key) => {
  if (asked !== undefined || focused === null) return;
  if (isPress(key)) {
    pressOn(focused);
  } else {
    const to = tabAt(destinationOf(list(), focused, key));
    if (to === focused) return;
    focused = to;
    stop = to;
    ask(to);
  }
};

export const appSelectsNone = () => {
  if (asked !== undefined || !follows || value === null) return;
  value = null;
  focused = null;
  stopOnTheValue();
};

/** @fair */
export const appHearsTheRequest = () => {
  if (asked === undefined) return;
  if (follows) {
    value = asked;
    if (focused !== null) stop = focused;
  }
  asked = undefined;
};

export const focusRestsOnATabOfTheList = () => focused === null || isEnabled(list(), focused);

export const theValueIsATabOfTheList = () => value === null || isEnabled(list(), value);

export const theTabStopIsATabOfTheList = () => isEnabled(list(), stop);

type Before = { value: Tab | null; focused: Tab | null; asked: Tab | undefined };

/** @always */
export const aHeldListKeepsItsValue = (before: Before) => follows || value === before.value;

/** @always */
export const theValueChangesOnlyAsTheAppDecides = (before: Before) =>
  value === before.value ||
  (before.asked !== undefined && value === before.asked) ||
  (value === null && focused === null && before.asked === undefined);

const isAnswered = () => asked === undefined;

/** @leadsTo isAnswered */
export const theAppHearsEveryRequest = () => !isAnswered();
