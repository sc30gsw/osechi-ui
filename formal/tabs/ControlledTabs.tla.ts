import { TLA } from "tla";
import {
  afterKey,
  isAcross,
  isEnabled,
  isPress,
  type Key,
  type RovingList,
} from "#/formal/tabs/roving-list.ts";
import { reachesTheApp, requestOfAKeyThatStays } from "#/packages/core/src/tabs-request.ts";

type Tab = 0 | 1 | 2 | 3;
type TabOrNone = -1 | Tab;

const none = -1;
const nothing = -2;
const tabs = [0, 1, 2, 3] as const;

let size!: 2 | 3 | 4;
let loop!: boolean;
let follows!: boolean;
let refused!: TabOrNone;
let deselects!: boolean;
let value!: TabOrNone;
let focused: TabOrNone = none;
let asked: -2 | TabOrNone = nothing;

if (refused >= size || value >= size) process.exit();

const list = (): RovingList => ({
  size,
  disabled: [],
  vertical: false,
  rightToLeft: false,
  loop,
  selectsOnMove: true,
  deselects,
});

const tabAt = (index: number | null): TabOrNone => {
  if (index === null) return none;
  const tab = tabs.find((each) => each === index);
  if (tab === undefined) throw new Error("everyIndexNamesATab");
  return tab;
};

const orNull = (tab: TabOrNone) => (tab === none ? null : tab);

const requestAfter = (request: TabOrNone): -2 | TabOrNone =>
  request !== value && reachesTheApp(orNull(request), deselects) ? request : nothing;

const pressOn = (tab: TabOrNone) => {
  asked = tab === refused ? nothing : requestAfter(tab);
};

const holdsWhatAPressAsks = (tab: TabOrNone) => {
  if (tab === refused && asked !== nothing) throw new Error("aRefusedTabAsksForNothing");
  if (tab !== refused && tab !== value && asked !== tab) throw new Error("aPressAsksForItsTab");
};

const moveOf = (from: Tab, key: Key) => {
  const next = afterKey(list(), { selected: orNull(value), focused: from }, key);
  const to = tabAt(next.focused);
  const request =
    to === from ? tabAt(requestOfAKeyThatStays(to, orNull(value), key, deselects)) : to;
  if (request !== tabAt(next.selected)) throw new Error("aKeyAsksForTheTabTheRovingListSelects");
  return { to, request };
};

export const click = (tab: Tab) => {
  if (asked !== nothing || !isEnabled(list(), tab)) return;
  focused = tab;
  pressOn(tab);
  holdsWhatAPressAsks(tab);
};

export const press = (key: Key) => {
  if (asked !== nothing || focused === none) return;
  if (isPress(key)) {
    pressOn(focused);
    holdsWhatAPressAsks(focused);
    return;
  }
  if (isAcross(list(), key)) return;
  const { to, request } = moveOf(focused, key);
  focused = to;
  asked = requestAfter(request);
  if (to !== value && asked !== to) throw new Error("aKeyAsksAgainForATabTheAppDoesNotHold");
};

export const appSelectsNone = () => {
  if (asked !== nothing || !follows || value === none) return;
  value = none;
  focused = none;
};

export const agentSets = (request: TabOrNone) => {
  if (asked !== nothing || request >= size) return;
  asked = requestAfter(request);
  const isAskedFor = request !== value && (request !== none || deselects);
  if (isAskedFor && asked !== request) {
    throw new Error("anAgentAsksForAnyTabAndForNoneWhereTheListDeselects");
  }
};

export const appHearsTheRequest = () => {
  if (asked === nothing) return;
  if (follows) value = asked;
  asked = nothing;
};
TLA.fair(appHearsTheRequest);

export const focusRestsOnATabOfTheListItShows = () =>
  focused === none || isEnabled(list(), focused);

export const theValueIsATabOfTheList = () => value === none || isEnabled(list(), value);

export const aListThatKeepsATabNeverAsksForNone = () => deselects || asked !== none;

type Before = { value: TabOrNone; focused: TabOrNone; asked: -2 | TabOrNone };

export const aHeldListKeepsItsValue = TLA.always(
  (before: Before) => follows || value === before.value,
);

export const theValueChangesOnlyAsTheAppDecides = TLA.always(
  (before: Before) =>
    value === before.value ||
    (before.asked !== nothing && value === before.asked) ||
    (value === none && focused === none && before.asked === nothing),
);

export const aTabIsAskedForOnlyWhenItIsNotTheValue = () => asked === nothing || asked !== value;

const nothingIsAsked = () => asked === nothing;

export const theAppHearsEveryRequest = TLA.leadsTo(() => !nothingIsAsked(), nothingIsAsked);
