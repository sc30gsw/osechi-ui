import { TLA } from "tla";
import {
  type ComboboxPress,
  type ComboboxTargetType,
  firstIndex,
  indexOnceUpdated,
  keyActionOf,
  lastIndex,
  listedIndex,
  nextIndex,
  noOption,
  previousIndex,
} from "#/packages/core/src/combobox-states.ts";

type Place = -1 | 0 | 1 | 2;

const most = 3;

let target!: ComboboxTargetType;
let loop!: boolean;
let total!: 0 | 3;
let disabled!: [boolean, boolean, boolean];
let active!: -1 | 2;
let opened = false;
let index: Place = -1;
let mark: Place = -1;
let waiting: "nothing" | "selected" | "active" | "activeOutrun" = "nothing";
let clicked: Place = -1;

if (total === 0 && (active !== noOption || disabled.some(Boolean))) process.exit();

const isDisabledAt = (place: number) => {
  if (place === 0) return disabled[0];
  return place === 1 ? disabled[1] : disabled[2];
};

const optionsNow = () => ({ total, isDisabled: isDisabledAt });

const isOn = (place: number) => place >= 0 && place < total && !isDisabledAt(place);

const enabledPlaces = () => [0, 1, 2].filter(isOn);

const wrapped = (place: number) => {
  if (total === 0) return noOption;
  if (place >= most) return 0;
  return place < 0 ? most - 1 : place;
};

const select = (asked: number) => {
  const place = listedIndex(asked, total);
  if (place !== wrapped(asked)) throw new Error("aPlaceOutsideTheListComesRound");
  index = place as Place;
  if (!isOn(place)) return;
  mark = place as Place;
  if (waiting === "active") waiting = "activeOutrun";
};

const ofEnds = (place: number | undefined) => (place === undefined ? noOption : place);

const following = () => {
  const on = enabledPlaces();
  const after = on.find((place) => place > index);
  if (after !== undefined) return after;
  return loop && on.length > 0 ? on[0] : index;
};

const preceding = () => {
  const on = enabledPlaces().toReversed();
  const before = on.find((place) => place < index);
  if (before !== undefined) return before;
  return loop && on.length > 0 ? on[0] : index;
};

const checked = (place: number, expected: number, rule: string) => {
  if (place !== expected) throw new Error(rule);
  return place;
};

const first = () =>
  checked(firstIndex(optionsNow()), ofEnds(enabledPlaces()[0]), "theFirstIsTheFirstEnabledOption");

const last = () =>
  checked(lastIndex(optionsNow()), ofEnds(enabledPlaces().at(-1)), "theLastIsTheLastEnabledOption");

const press = (pressed: ComboboxPress) => {
  clicked = noOption;
  const action = keyActionOf(pressed, {
    opened,
    selectedIndex: index,
    targetType: target,
    isTyping: false,
  });
  if (action === "open-and-select") {
    opened = true;
    select(active === noOption ? 0 : active);
    waiting = "selected";
  }
  if (action === "select-next") {
    select(checked(nextIndex(index, optionsNow(), loop), following(), "downGoesToTheNextOption"));
  }
  if (action === "select-previous") {
    const place = previousIndex(index, optionsNow(), loop);
    select(checked(place, preceding(), "upGoesToThePreviousOption"));
  }
  if (action === "select-first") select(first());
  if (action === "select-last") select(last());
  if (action === "click-selected" && isOn(index)) clicked = index;
  if (action === "open") opened = true;
  if (action === "close") opened = false;
  if (action === "toggle") opened = !opened;
};

const keepsItsPlace = (before: { index: Place; mark: Place }, rule: string) => {
  if (index !== before.index || mark !== before.mark) throw new Error(rule);
};

const isSelected = () => {
  if (isOn(index) && mark !== index) throw new Error("anEnabledOptionReachedIsSelected");
};

const pressArrow = (code: "ArrowDown" | "ArrowUp") => {
  const before = { opened, index };
  const wanted = code === "ArrowDown" ? following() : preceding();
  press({ code, key: code });
  if (!opened) throw new Error("anArrowOpensTheList");
  if (before.opened && index !== wrapped(wanted)) throw new Error("anArrowMovesToTheNextOption");
  if (
    !before.opened &&
    (waiting !== "selected" ||
      index !== (total === 0 ? noOption : wrapped(active === noOption ? 0 : active)))
  ) {
    throw new Error("anArrowOnAClosedListStartsAtTheActiveOption");
  }
  isSelected();
};

export const arrowDown = () => pressArrow("ArrowDown");

export const arrowUp = () => pressArrow("ArrowUp");

const pressEnd = (code: "Home" | "End", wanted: number) => {
  const before = { index, mark };
  const wasOpened = opened;
  press({ code, key: code });
  if (opened !== wasOpened) throw new Error("homeAndEndOpenNothing");
  if (!opened || target === "input") {
    keepsItsPlace(before, "aFieldKeepsItsHomeAndItsEnd");
    return;
  }
  if (index !== wrapped(wanted)) throw new Error("homeAndEndSelectTheEndsOfAnOpenButton");
  isSelected();
};

export const home = () => pressEnd("Home", ofEnds(enabledPlaces()[0]));

export const end = () => pressEnd("End", ofEnds(enabledPlaces().at(-1)));

export const enter = () => {
  const before = { index, mark };
  const clicks = opened && index !== noOption;
  const opensNow = opened || target === "button";
  press({ code: "Enter", key: "Enter" });
  keepsItsPlace(before, "enterMovesNothing");
  if (opened !== opensNow || clicked !== (clicks && isOn(index) ? index : noOption)) {
    throw new Error("enterClicksTheSelectedOptionOrOpensAButton");
  }
};

export const space = () => {
  const before = { index, mark };
  const opensNow = target === "button" ? !opened : opened;
  press({ code: "Space", key: " " });
  keepsItsPlace(before, "spaceMovesNothing");
  if (opened !== opensNow) throw new Error("spaceTogglesAButtonAlone");
};

export const escape = () => {
  const before = { index, mark };
  press({ code: "Escape", key: "Escape" });
  keepsItsPlace(before, "escapeMovesNothing");
  if (opened) throw new Error("escapeCloses");
};

export const appToggles = () => {
  clicked = noOption;
  opened = !opened;
};

export const selectFirst = () => {
  clicked = noOption;
  select(first());
  isSelected();
};

export const selectLast = () => {
  clicked = noOption;
  select(last());
  isSelected();
};

export const reset = () => {
  clicked = noOption;
  index = noOption;
  mark = noOption;
};

export const askForSelected = () => {
  clicked = noOption;
  waiting = "selected";
};

export const askForActive = () => {
  clicked = noOption;
  waiting = "active";
};

export const settle = () => {
  if (waiting === "nothing") return;
  const outrun = waiting === "activeOutrun";
  const wanted = waiting === "selected" || (outrun && mark !== noOption) ? mark : active;
  clicked = noOption;
  index = indexOnceUpdated(
    waiting === "selected" ? "selected" : "active",
    { selected: mark, active },
    outrun,
  ) as Place;
  waiting = "nothing";
  if (index !== wanted) throw new Error("aLookTakesTheOptionItAskedForUnlessOutrun");
};

export const theSelectedOptionIsEnabled = () => mark === noOption || isOn(mark);

type Before = { opened: boolean };

export const onlyEnterOnAnOpenListClicks = TLA.always(
  (before: Before) => clicked === noOption || (before.opened && opened && clicked === index),
);
