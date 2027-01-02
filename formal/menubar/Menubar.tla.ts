import {
  type MenubarAnswer,
  menubarClose,
  menubarDismissal,
  menubarDropdownKey,
  menubarEnter,
  menubarMove,
  menubarOpen,
  menubarPress,
  menubarStep,
  menubarStop,
  menubarTargetKey,
} from "#/packages/core/src/menubar-states.ts";

type Menu = 0 | 1 | 2;
type Place = "nowhere" | "target" | "item";
type Key = "ArrowLeft" | "ArrowRight" | "ArrowDown" | "ArrowUp" | "Home" | "End" | "Escape" | "Tab";

const menus: readonly Menu[] = [0, 1, 2];

let trigger!: "click" | "hover";
let owned!: boolean;
let loop!: boolean;
let off!: -1 | Menu;
let open: -1 | Menu = -1;
let source: "none" | "click" | "hover" = "none";
let stop: Menu = off === 0 ? 1 : 0;
let place: Place = "nowhere";
let focused: Menu = 0;
let leaves = false;

const isOff = (menu: Menu) => menu === off;
const disabled = () => menus.map(isOff);
const state = () => ({
  open: open === -1 ? null : open,
  source: source === "none" ? null : source,
  active: stop,
});

const checkTabStop = ({ active, focus }: MenubarAnswer) => {
  const reached = focus?.menu as Menu | undefined;
  if (reached !== undefined && !isOff(reached) && active !== reached) {
    throw new Error("theTabStopGoesWithTheFocus");
  }
};

const landOn = (focus: MenubarAnswer["focus"]) => {
  if (focus !== undefined && focus.on === "target") {
    place = "target";
    focused = focus.menu as Menu;
  } else if (focus !== undefined && open === focus.menu) {
    place = "item";
    focused = focus.menu as Menu;
  }
  if (place === "item" && open !== focused) place = "target";
};

const follow = (answer: MenubarAnswer, grants: boolean) => {
  const was = open;
  checkTabStop(answer);
  const opens = (answer.open ?? -1) as -1 | Menu;
  const takes = !owned || grants || opens === open;
  open = takes ? opens : open;
  const opened = answer.source === "hover" && opens === open ? "hover" : "click";
  source = open === -1 ? "none" : opened;
  stop = menubarStop(disabled(), {
    open: open === -1 ? null : open,
    active: answer.active,
  }) as Menu;
  landOn(answer.focus);
  if (owned && !grants && open !== was) throw new Error("onlyItsAppMovesAnOwnedMenu");
};

const checkOpenedToStay = (was: -1 | Menu, answer: MenubarAnswer) => {
  if (answer.open !== null && answer.open !== was && answer.source !== "click") {
    throw new Error("onlyThePointerOpensAMenuThatTheNextPressKeeps");
  }
};

export const press = (menu: Menu, grants: boolean) => {
  if (isOff(menu) || (!owned && !grants)) return;
  const was = open;
  const wasHovered = source === "hover";
  place = "target";
  focused = menu;
  leaves = false;
  const answer = menubarPress(menu, state());
  if (was !== menu && answer.open !== menu) throw new Error("aPressOnAClosedMenuOpensIt");
  if (was === menu && wasHovered && answer.open !== menu) {
    throw new Error("aPressKeepsAMenuThatThePointerOpened");
  }
  if (was === menu && !wasHovered && answer.open !== null) {
    throw new Error("aPressOnAnOpenMenuClosesIt");
  }
  if (answer.open === menu && (answer.source !== "click" || answer.active !== menu)) {
    throw new Error("aPressHoldsItsMenuOpen");
  }
  follow(answer, grants);
};

export const enter = (menu: Menu, grants: boolean) => {
  if (isOff(menu) || (!owned && !grants)) return;
  const was = open;
  const had = place;
  const answer = menubarEnter(menu, state(), trigger, place !== "nowhere");
  const opens = trigger === "hover" || was !== -1;
  if (opens !== (answer.open === menu)) throw new Error("thePointerOpensOnlyOnHoverOrAfterAPress");
  leaves = false;
  follow(answer, grants);
  if (had === "nowhere" && place !== "nowhere") throw new Error("thePointerTakesNoFocusOfThePage");
  const goesOn = trigger === "hover" || (was !== -1 && was !== menu);
  if (goesOn && had !== "nowhere" && (place !== "target" || focused !== menu)) {
    throw new Error("thePointerTakesTheFocusOfTheBarAlong");
  }
};

export const leave = () => {
  if (trigger !== "hover") return;
  leaves = true;
};

export const delayEnds = (grants: boolean) => {
  if (!leaves || (!owned && !grants)) return;
  leaves = false;
  const inside = place === "item";
  follow(open === -1 ? state() : menubarDismissal(open, state(), inside), grants);
};

const isArrow = (key: Key) => key === "ArrowLeft" || key === "ArrowRight";
const closes = (key: Key) => key === "Escape" || key === "Tab";
const moves = (key: Key) => isArrow(key) || key === "Home" || key === "End";

const checkMove = (key: Key, from: Menu, was: -1 | Menu) => {
  if (isOff(focused)) throw new Error("aKeyPassesOverADisabledMenu");
  if (key === "Home" && menus.some((menu) => menu < focused && !isOff(menu))) {
    throw new Error("homeGoesToTheFirstMenu");
  }
  if (key === "End" && menus.some((menu) => menu > focused && !isOff(menu))) {
    throw new Error("endGoesToTheLastMenu");
  }
  if (isArrow(key) && loop && focused === from) throw new Error("anArrowGoesRoundWithLoop");
  const wrapped = key === "ArrowRight" ? focused < from : focused > from;
  if (isArrow(key) && !loop && wrapped) throw new Error("anArrowStopsAtTheEndWithoutLoop");
  if (was === -1 && open !== -1) throw new Error("aMoveOpensNothingByItself");
  if (was !== -1 && !owned && open !== focused) throw new Error("anOpenMenuFollowsTheFocus");
};

const answerTo = (key: Key): MenubarAnswer & { readonly prevents: boolean } => {
  const layout = { disabled: disabled(), loop, rightToLeft: false };
  if (place === "target") return menubarTargetKey(focused, key, state(), layout);
  return key === "Escape"
    ? { ...menubarDismissal(focused, state(), true), prevents: true }
    : menubarDropdownKey(focused, key, state(), layout);
};

const checkEntry = (
  key: "ArrowDown" | "ArrowUp",
  { open: opens, source: by, focus }: MenubarAnswer,
) => {
  if (opens !== focused || by !== "click") throw new Error("aKeyHoldsItsMenuOpen");
  if (focus?.menu !== focused || focus.on !== (key === "ArrowDown" ? "first" : "last")) {
    throw new Error("arrowDownGoesToTheFirstItemAndArrowUpToTheLast");
  }
};

const checkArrowInAMenu = ({ focus }: MenubarAnswer) => {
  if (focus === undefined) return;
  if (focus.menu === focused) throw new Error("anArrowAtTheEndStaysOnItsItem");
  if (focus.on !== "first") throw new Error("anArrowInAMenuGoesToTheFirstItemOfTheNext");
};

const checkClosing = ({ open: opens, focus }: MenubarAnswer) => {
  if (opens !== null) throw new Error("escapeAndTabCloseTheMenu");
  if (place === "item" && focus?.on !== "target") {
    throw new Error("aClosedMenuGivesItsFocusToItsTarget");
  }
};

const checkAnswer = (key: Key, answer: MenubarAnswer & { readonly prevents: boolean }) => {
  checkOpenedToStay(open, answer);
  if (key === "Tab" && answer.prevents) throw new Error("tabLeavesTheMenubar");
  if (moves(key) && !answer.prevents) throw new Error("aKeyThatMovesNeverScrolls");
  if (key === "ArrowDown" || key === "ArrowUp") checkEntry(key, answer);
  if (place === "item" && isArrow(key)) checkArrowInAMenu(answer);
  if (closes(key)) checkClosing(answer);
};

export const pressKey = (key: Key, grants: boolean) => {
  if (place === "nowhere" || isOff(focused) || (!owned && !grants)) return;
  if (place === "item" && !isArrow(key) && !closes(key)) return;
  const from = focused;
  const was = open;
  const isRefused = place === "item" && owned && !grants;
  leaves = false;
  const answer = answerTo(key);
  checkAnswer(key, answer);
  follow(answer, grants);
  if (moves(key) && !isRefused) checkMove(key, from, was);
  if (closes(key) && focused !== from) throw new Error("escapeAndTabStayOnTheMenu");
};

export const blur = () => {
  place = "nowhere";
  focused = 0;
};

export const write = (menu: -1 | Menu) => {
  if (!owned || menu === open) return;
  open = menu;
  source = menu === -1 ? "none" : "click";
  stop = menubarStop(disabled(), { open: menu === -1 ? null : menu, active: stop }) as Menu;
  if (place === "item") place = "target";
};

export const appOpens = (menu: Menu) => {
  if (isOff(menu)) return;
  follow(menubarOpen(menu, trigger), true);
  if (open !== menu || source !== trigger) throw new Error("theAppOpensTheMenuItNames");
};

export const appCloses = () => {
  const before = stop;
  follow(menubarClose(state()), true);
  if (open !== -1) throw new Error("theAppClosesTheOpenMenu");
  if (stop !== before) throw new Error("aClosedMenuKeepsTheTabStop");
};

export const appFocuses = (menu: Menu) => {
  if (isOff(menu)) return;
  const was = open;
  const answer = menubarMove(menu, state());
  checkOpenedToStay(was, answer);
  follow(answer, true);
  if (place !== "target" || focused !== menu) throw new Error("theAppFocusesTheTargetItNames");
  if (was === -1 && open !== -1) throw new Error("aMoveOpensNothingByItself");
  if (was !== -1 && open !== menu) throw new Error("anOpenMenuFollowsTheFocus");
};

export const appSteps = (key: "ArrowLeft" | "ArrowRight") => {
  const from = stop;
  const was = open;
  const layout = { disabled: disabled(), loop, rightToLeft: false };
  const reached = menubarStep(from, key, layout);
  if (reached === undefined) throw new Error("aStepGoesSomewhere");
  follow(menubarMove(reached, state()), true);
  checkMove(key, from, was);
};

export const theTabStopIsEnabled = () => !isOff(stop);

export const theTabStopIsTheOpenMenu = () => open === -1 || isOff(open) || stop === open;

export const onlyAnOpenMenuHoldsTheFocusInItsItems = () => place !== "item" || open === focused;
