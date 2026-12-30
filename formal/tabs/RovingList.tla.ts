import { TLA } from "tla";
import {
  afterClick,
  afterKey,
  isAcross,
  isEnabled,
  isPress,
  type Key,
  type RovingList,
  type Selection,
  shiftTabReturnsTo,
  tabLeavesForThePanel,
  tabStopOf,
} from "#/formal/tabs/roving-list.ts";

type Tab = 0 | 1 | 2 | 3;
type Last = "none" | "click" | "clickDisabled" | "Tab" | "Shift+Tab" | Key;

const none = -1;
const tabs = [0, 1, 2, 3] as const;

let size!: 2 | 3 | 4;
let disabled!: [boolean, boolean, boolean, boolean];
let vertical!: boolean;
let rightToLeft!: boolean;
let loop!: boolean;
let selectsOnMove!: boolean;
let deselects!: boolean;
let selected!: -1 | Tab;
let focused: -1 | Tab = none;
let inPanel = false;
let last: Last = "none";

const isInTheList = (tab: Tab) => tab < size;

const list = (): RovingList => ({
  size,
  disabled: [disabled[0], disabled[1], disabled[2], disabled[3]],
  vertical,
  rightToLeft,
  loop,
  selectsOnMove,
  deselects,
});

const isAList = () =>
  tabs.every((tab) => isInTheList(tab) || !disabled[tab]) &&
  tabs.some((tab) => isInTheList(tab) && !disabled[tab]);

if (!isAList()) process.exit();
if (selected !== none && !isEnabled(list(), selected)) process.exit();

const tabAt = (index: number | null): -1 | Tab => {
  if (index === null) return none;
  const tab = tabs.find((each) => each === index);
  if (tab === undefined) throw new Error("everyIndexNamesATab");
  return tab;
};

const selectionNow = (): Selection => ({
  selected: selected === none ? null : selected,
  focused: focused === none ? null : focused,
});

const become = (next: Selection, action: Last) => {
  selected = tabAt(next.selected);
  focused = tabAt(next.focused);
  inPanel = false;
  last = action;
};

export const click = (tab: Tab) => {
  if (isEnabled(list(), tab)) become(afterClick(list(), selectionNow(), tab), "click");
};

export const clickDisabled = (tab: Tab) => {
  if (disabled[tab]) last = "clickDisabled";
};

export const press = (key: Key) => {
  if (focused === none) return;
  const next = afterKey(list(), selectionNow(), key);
  selected = tabAt(next.selected);
  focused = tabAt(next.focused);
  inPanel = false;
  last = key;
};

export const pressTab = () => {
  if (focused === none) return;
  inPanel = tabLeavesForThePanel(selectionNow());
  focused = none;
  last = "Tab";
};

export const pressShiftTab = () => {
  if (!inPanel) return;
  focused = tabAt(shiftTabReturnsTo(list(), selectionNow()));
  inPanel = false;
  last = "Shift+Tab";
};

export const focusRestsOnAnEnabledTab = () => focused === none || isEnabled(list(), focused);

export const selectionRestsOnAnEnabledTab = () => selected === none || isEnabled(list(), selected);

export const anArrowSelectsTheTabItFocuses = () =>
  !selectsOnMove || focused === none || selected === none || selected === focused;

export const theTabStopIsAnEnabledTab = () => isEnabled(list(), tabStopOf(list(), selectionNow()));

export const focusIsOnATabOrThePanelNotBoth = () => !inPanel || focused === none;

export const tabFromATabMovesFocusToTheSelectedTabsPanel = () =>
  last !== "Tab" || (focused === none && inPanel === (selected !== none));

export const shiftTabFromThePanelMovesFocusToTheSelectedTab = () =>
  last !== "Shift+Tab" || (!inPanel && focused === selected);

type Before = { selected: -1 | Tab; focused: -1 | Tab };

const keyOf = (action: Last): Key | undefined =>
  action === "none" ||
  action === "click" ||
  action === "clickDisabled" ||
  action === "Tab" ||
  action === "Shift+Tab"
    ? undefined
    : action;

const moveNow = () => {
  const key = keyOf(last);
  return key === undefined || isPress(key) ? undefined : key;
};

const isUnchanged = (before: Before) => selected === before.selected && focused === before.focused;

export const aKeyAcrossTheOrientationChangesNothing = TLA.always((before: Before) => {
  const key = keyOf(last);
  return key === undefined || !isAcross(list(), key) || isUnchanged(before);
});

export const aKeyAlongTheListSelectsAnUnselectedTabItLeavesFocusOn = TLA.always(
  (before: Before) => {
    const key = moveNow();
    if (key === undefined || !selectsOnMove || isAcross(list(), key)) return true;
    return before.selected === focused || selected === focused;
  },
);

export const onlyAnArrowWithNoTabToMoveToDeselects = TLA.always((before: Before) => {
  const key = moveNow();
  if (key === undefined || before.selected === none || selected !== none) return true;
  return (
    deselects &&
    selectsOnMove &&
    key !== "Home" &&
    key !== "End" &&
    before.focused === before.selected &&
    focused === before.focused
  );
});

export const anArrowWithNoTabToMoveToDeselectsTheSelectedTab = TLA.always((before: Before) => {
  const key = moveNow();
  if (key === undefined || key === "Home" || key === "End" || isAcross(list(), key)) return true;
  const stays =
    before.focused !== none && before.focused === before.selected && focused === before.focused;
  return !deselects || !selectsOnMove || !stays || selected === none;
});

export const aKeySelectsNothingWhereArrowsDoNotSelect = TLA.always((before: Before) => {
  const key = moveNow();
  return key === undefined || selectsOnMove || selected === before.selected;
});

export const aPressSelectsTheFocusedTabOrNoneWhereItDeselects = TLA.always((before: Before) => {
  const key = keyOf(last);
  if (last !== "click" && (key === undefined || !isPress(key))) return true;
  return selected === (deselects && before.selected === focused ? none : focused);
});

export const enterAndSpaceKeepFocus = TLA.always((before: Before) => {
  const key = keyOf(last);
  return key === undefined || !isPress(key) || focused === before.focused;
});

export const aClickOnADisabledTabChangesNothing = TLA.always(
  (before: Before) => last !== "clickDisabled" || isUnchanged(before),
);
