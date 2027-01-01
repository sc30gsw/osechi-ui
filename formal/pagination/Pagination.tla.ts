import { TLA } from "tla";
import {
  givesFocusAway,
  inThePlaceOf,
  isAtEnd,
  landingOrder,
  lastPage,
} from "#/packages/core/src/pagination-states.ts";
import type { PaginationEdge } from "#/packages/core/src/pagination-states.ts";

type Page = 1 | 2 | 3;
type PageControl = "p1" | "p2" | "p3";
type Control = PageControl | PaginationEdge;
type Place = Control | "elsewhere" | "nowhere";

const leading: PaginationEdge[] = ["first", "previous"];
const trailing: PaginationEdge[] = ["next", "last"];

let owner!: "own" | "app";
let page!: Page;
let total!: Page;
let disabled = false;
let focus: Place = "nowhere";
let owed: PaginationEdge | "none" = "none";

if (page > total) process.exit();

const controlOf = (number: number): PageControl =>
  number === 1 ? "p1" : number === 2 ? "p2" : "p3";

const pageOf = (control: Place) =>
  control === "p1" ? 1 : control === "p2" ? 2 : control === "p3" ? 3 : 0;

const isEdge = (place: Place): place is PaginationEdge =>
  place === "first" || place === "previous" || place === "next" || place === "last";

const position = () => ({ active: page, first: 1, last: lastPage(total, 1) });

const pageControls = () => {
  const last = lastPage(total, 1);
  return ([1, 2, 3] as const).filter((number) => number <= last).map(controlOf);
};

const controls = (): Control[] => {
  if (disabled) return [];
  const isOpen = (edge: PaginationEdge) => !isAtEnd(edge, position());
  return [...leading.filter(isOpen), ...pageControls(), ...trailing.filter(isOpen)];
};

const isAControl = (place: Place) => place !== "elsewhere" && place !== "nowhere";

const takesFocus = (place: Place) => controls().some((control) => control === place);

const placeOf = (edge: PaginationEdge) => {
  if (focus === edge) return "control";
  return focus === "nowhere" ? "nowhere" : "elsewhere";
};

const focusNow = (): Place => {
  const enabled = controls();
  const giver = [...leading, ...trailing].find((edge) =>
    givesFocusAway({
      ended: !disabled && isAtEnd(edge, position()),
      pressed: owed === edge,
      focus: placeOf(edge),
    }),
  );
  if (giver !== undefined) {
    const active = enabled.find((control) => control === controlOf(page));
    return landingOrder(giver, active, enabled)[0] ?? "nowhere";
  }
  const number = pageOf(focus);
  if (number !== 0 && !disabled && !takesFocus(focus)) {
    return inThePlaceOf(number - 1, pageControls()) ?? "nowhere";
  }
  return isAControl(focus) && !takesFocus(focus) ? "nowhere" : focus;
};

const landsOnTheActivePage = (place: Place) =>
  isEdge(place) && !disabled && isAtEnd(place, position());

const checkAnEdge = (before: Place, wasOwed: PaginationEdge | "none") => {
  const active = controlOf(page);
  if (landsOnTheActivePage(before) && focus !== active) {
    throw new Error("aFocusedEdgeThatEndsGivesItsFocusToTheActivePage");
  }
  if (before !== "nowhere") return;
  const isOwed = wasOwed !== "none" && landsOnTheActivePage(wasOwed);
  if (isOwed && focus !== active) throw new Error("anEdgeBlurredBeforeTheAnswerGivesTheSame");
  if (!isOwed && focus !== "nowhere") throw new Error("focusThatNobodyIsOwedStaysNowhere");
};

const checkAPage = (before: Place) => {
  if (pageOf(before) === 0) return;
  if (takesFocus(before) && focus !== before) throw new Error("aFocusedPageThatStaysKeepsFocus");
  if (!disabled && pageOf(before) > total && focus !== controlOf(total)) {
    throw new Error("aFocusedPageThatGoesGivesItsFocusToTheLastPage");
  }
};

const change = (to: Page, end: Page, off: boolean) => {
  const before = focus;
  const wasOwed = owed;
  page = to;
  total = end;
  disabled = off;
  focus = focusNow();
  owed = "none";
  checkAnEdge(before, wasOwed);
  checkAPage(before);
  if (before === "elsewhere" && focus !== before) throw new Error("focusInTheAppIsNeverTaken");
};

const within = (number: number): Page => {
  const last = lastPage(total, 1);
  if (number <= 1) return 1;
  return number >= last ? total : 2;
};

const asked = (): Page => {
  if (focus === "first") return 1;
  if (focus === "last") return total;
  if (focus === "previous") return within(page - 1);
  if (focus === "next") return within(page + 1);
  return within(pageOf(focus));
};

const press = (to: Page) => {
  owed = isEdge(focus) ? focus : "none";
  if (to !== page) change(to, total, disabled);
};

const pressTheFocused = () => {
  if (!isAControl(focus)) return;
  press(asked());
  if (page > total) throw new Error("aPressLandsOnAPage");
};

export const moveFocus = (place: Place) => {
  if (place === focus || (isAControl(place) && !takesFocus(place))) return;
  focus = place;
  if (place !== "nowhere") owed = "none";
};

export const leave = () => {
  if (focus === "nowhere" && owed === "none") return;
  focus = "nowhere";
  owed = "none";
};

export const pressOwn = () => {
  if (owner === "own") pressTheFocused();
};

export const take = () => {
  if (owner === "app") pressTheFocused();
};

export const refuse = () => {
  if (owner !== "app" || !isAControl(focus)) return;
  const pageBefore = page;
  const focusBefore = focus;
  press(page);
  if (page !== pageBefore || focus !== focusBefore) throw new Error("aRefusedPressMovesNothing");
};

export const write = (number: Page) => {
  if (owner !== "app" || number === page || number > total) return;
  change(number, total, disabled);
};

export const resize = (end: Page) => {
  if (end !== total) change(page, end, disabled);
};

export const switchDisabled = () => change(page, total, !disabled);

const isOpen = (back: boolean, forth: boolean) =>
  takesFocus("first") === back &&
  takesFocus("previous") === back &&
  takesFocus("next") === forth &&
  takesFocus("last") === forth;

export const anEdgeControlIsEnabledUnlessItLeadsNowhere = () =>
  disabled ? isOpen(false, false) : isOpen(page !== 1, page !== total);

export const everyPageHasAControl = () =>
  ([1, 2, 3] as const).every(
    (number) => takesFocus(controlOf(number)) === (!disabled && number <= total),
  );

export const focusSitsOnAControlThatTakesIt = () => !isAControl(focus) || takesFocus(focus);

export const aRefusedPressIsForgottenOnceFocusMovesOn = TLA.always(
  (before: { focus: Place }) => focus === before.focus || focus === "nowhere" || owed === "none",
);

export const onlyAPressThatWaitsIsOwed = () =>
  owed === "none" || focus === "nowhere" || focus === owed;
