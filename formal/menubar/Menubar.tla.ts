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

const follow = (answer: MenubarAnswer, grants: boolean) => {
  const opens = (answer.open ?? -1) as -1 | Menu;
  const takes = !owned || grants || opens === open;
  open = takes ? opens : open;
  const opened = answer.source === "hover" && opens === open ? "hover" : "click";
  source = open === -1 ? "none" : opened;
  stop = menubarStop(disabled(), {
    open: open === -1 ? null : open,
    active: answer.active,
  }) as Menu;
  const focus = answer.focus;
  if (focus !== undefined && focus.on === "target") {
    place = "target";
    focused = focus.menu as Menu;
  } else if (focus !== undefined && open === focus.menu) {
    place = "item";
    focused = focus.menu as Menu;
  }
  if (place === "item" && open !== focused) place = "target";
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

const checkMove = (key: Key, from: Menu, was: -1 | Menu) => {
  if (isOff(focused)) throw new Error("aKeyPassesOverADisabledMenu");
  if (key === "Home" && menus.some((menu) => menu < focused && !isOff(menu))) {
    throw new Error("homeGoesToTheFirstMenu");
  }
  if (key === "End" && menus.some((menu) => menu > focused && !isOff(menu))) {
    throw new Error("endGoesToTheLastMenu");
  }
  const isArrow = key === "ArrowLeft" || key === "ArrowRight";
  if (isArrow && loop && focused === from) throw new Error("anArrowGoesRoundWithLoop");
  const wrapped = key === "ArrowRight" ? focused < from : focused > from;
  if (isArrow && !loop && wrapped) throw new Error("anArrowStopsAtTheEndWithoutLoop");
  if (was === -1 && open !== -1) throw new Error("aMoveOpensNothingByItself");
  if (was !== -1 && !owned && open !== focused) throw new Error("anOpenMenuFollowsTheFocus");
};

export const pressKey = (key: Key, grants: boolean) => {
  if (place === "nowhere" || isOff(focused) || (!owned && !grants)) return;
  const isOfTheList = key === "Home" || key === "End" || key === "ArrowDown" || key === "ArrowUp";
  if (place === "item" && isOfTheList) return;
  const from = focused;
  const was = open;
  const on = place;
  leaves = false;
  const layout = { disabled: disabled(), loop, rightToLeft: false };
  const answer =
    on === "target"
      ? menubarTargetKey(from, key, state(), layout)
      : key === "Escape"
        ? { ...menubarDismissal(from, state(), true), prevents: true }
        : menubarDropdownKey(from, key, state(), layout);
  const moves = key === "ArrowLeft" || key === "ArrowRight" || key === "Home" || key === "End";
  if (key === "Tab" && answer.prevents) throw new Error("tabLeavesTheMenubar");
  if (moves && !answer.prevents) throw new Error("aKeyThatMovesNeverScrolls");
  follow(answer, grants);
  const isRefused = on === "item" && owned && !grants;
  if (moves && !isRefused) checkMove(key, from, was);
  if (key === "ArrowDown" && (answer.open !== from || answer.focus?.on !== "first")) {
    throw new Error("arrowDownOpensAtTheFirstItem");
  }
  if (key === "ArrowUp" && (answer.open !== from || answer.focus?.on !== "last")) {
    throw new Error("arrowUpOpensAtTheLastItem");
  }
  const closes = key === "Escape" || key === "Tab";
  if (closes && answer.open !== null) throw new Error("escapeAndTabCloseTheMenu");
  if (closes && focused !== from) throw new Error("escapeAndTabStayOnTheMenu");
  if (closes && !owned && place === "item") throw new Error("aClosedMenuGivesItsFocusToItsTarget");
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

export const appOpens = (menu: Menu, grants: boolean) => {
  if (isOff(menu) || (!owned && !grants)) return;
  follow(menubarOpen(menu, trigger), grants);
  if (!owned && (open !== menu || source !== trigger)) throw new Error("theAppOpensTheMenuItNames");
};

export const appCloses = (grants: boolean) => {
  if (!owned && !grants) return;
  follow(menubarClose(state()), grants);
  if (!owned && open !== -1) throw new Error("theAppClosesTheOpenMenu");
};

export const appFocuses = (menu: Menu, grants: boolean) => {
  if (isOff(menu) || (!owned && !grants)) return;
  const was = open;
  follow(menubarMove(menu, state()), grants);
  if (place !== "target" || focused !== menu) throw new Error("theAppFocusesTheTargetItNames");
  if (was === -1 && open !== -1) throw new Error("aMoveOpensNothingByItself");
  if (was !== -1 && !owned && open !== menu) throw new Error("anOpenMenuFollowsTheFocus");
};

export const appSteps = (key: "ArrowLeft" | "ArrowRight", grants: boolean) => {
  if (!owned && !grants) return;
  const from = stop;
  const was = open;
  const layout = { disabled: disabled(), loop, rightToLeft: false };
  const reached = menubarStep(from, key, layout);
  if (reached === undefined) throw new Error("aStepGoesSomewhere");
  follow(menubarMove(reached, state()), grants);
  checkMove(key, from, was);
};

export const theTabStopIsEnabled = () => !isOff(stop);

export const theTabStopIsTheOpenMenu = () => open === -1 || isOff(open) || stop === open;

export const onlyAnOpenMenuHoldsTheFocusInItsItems = () => place !== "item" || open === focused;
