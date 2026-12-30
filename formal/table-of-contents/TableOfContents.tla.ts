import { TLA } from "tla";
import { headingsAtPlaces, shownHeadings } from "#/packages/core/src/table-of-contents-states.ts";

type Heading = "a" | "b";
type Listed = "none" | "a" | "b" | "ab";
type Place = 0 | 1;
type Focus = "nothing" | Heading | "1" | "2";

let initial!: "none" | "named" | "unnamed";
let page!: Listed;
let shown!: Listed;
let top!: Place;
let read = false;
let active: 0 | 1 | 2 = 0;
let focus: Focus = "nothing";

if (shown !== (initial === "none" ? "none" : "ab")) process.exit();

const headingsIn = (listed: Listed): Heading[] => {
  if (listed === "none") return [];
  return listed === "ab" ? ["a", "b"] : [listed];
};

const listedOf = (hasA: boolean, hasB: boolean): Listed => {
  if (hasA) return hasB ? "ab" : "a";
  return hasB ? "b" : "none";
};

const has = (listed: Listed, heading: Heading) => listed === "ab" || listed === heading;

const positionOf = (heading: Heading): Place => (heading === "a" ? 0 : 1);

const nodeOf = (listed: Listed, at: number, on: Listed): Heading | "gone" => {
  const heading = headingsIn(listed)[at];
  if (has(on, heading)) return heading;
  const others = headingsIn(on);
  return at < others.length ? others[at] : "gone";
};

const distanceOf = (listed: Listed, at: number, on: Listed, from: Place) => {
  const node = nodeOf(listed, at, on);
  return node === "gone" || positionOf(node) === from ? 0 : 1;
};

const nearestIn = (listed: Listed, on: Listed, from: Place): 0 | 1 | 2 => {
  if (listed === "none") return 0;
  if (listed !== "ab") return 1;
  return distanceOf(listed, 1, on, from) <= distanceOf(listed, 0, on, from) ? 2 : 1;
};

const initialHeading = (value: Heading) =>
  initial === "named" ? { depth: 2, value, id: value } : { depth: 2, value };

const initialHeadings = () =>
  initial === "none" ? [] : [initialHeading("a"), initialHeading("b")];

const readHeading = (id: Heading) => ({
  depth: 2,
  value: id,
  id,
  getNode: () => undefined as never,
});

const keysOf = (listed: Listed, isRead: boolean, joins: Listed) => {
  const given = initialHeadings();
  const joined = headingsAtPlaces(given, headingsIn(joins).map(readHeading));
  const headings = headingsIn(listed).map(readHeading);
  const controls = isRead
    ? shownHeadings({ initial: given, read: { headings, joined } })
    : shownHeadings({ initial: given });
  return controls.map(({ key }) => String(key));
};

const nameAt = (listed: Listed, isRead: boolean, at: number) => {
  if (initial === "unnamed" && !isRead) return at === 0 ? "1" : "2";
  return headingsIn(listed)[at];
};

const focusAfterReading = (): Focus => {
  const joins = read ? shown : page;
  const before = keysOf(shown, read, joins);
  const after = keysOf(page, true, joins);
  if (after.length !== headingsIn(page).length) throw new Error("theControlsAreTheHeadingsRead");
  const focused = headingsIn(shown).findIndex((_, at) => nameAt(shown, read, at) === focus);
  const kept = focused < 0 ? -1 : after.indexOf(before[focused]);
  return kept < 0 ? "nothing" : headingsIn(page)[kept];
};

const checkTheFocus = (before: Focus) => {
  if (before === "nothing") return;
  if (before === "a" || before === "b") {
    if (focus === (has(page, before) ? before : "nothing")) return;
    throw new Error("theFocusStaysOnAHeadingThatStays");
  }
  const place = before === "1" ? 0 : 1;
  const headings = headingsIn(page);
  if (focus !== (place < headings.length ? headings[place] : "nothing")) {
    throw new Error("theFirstReadingJoinsAControlToTheHeadingAtItsPlace");
  }
};

const readNow = () => {
  const before = focus;
  focus = focusAfterReading();
  read = true;
  shown = page;
  active = nearestIn(page, page, top);
  checkTheFocus(before);
};

const scrollTo = (place: Place) => {
  if (read && place !== top) active = nearestIn(shown, page, place);
  top = place;
};

export const firstRead = () => {
  if (!read) readNow();
};

export const reinitialize = () => {
  if (read) readNow();
};

const mustStillList = (before: Listed) => {
  if (shown !== before) throw new Error("onlyAReadingChangesTheList");
};

export const scroll = () => {
  const before = shown;
  scrollTo(top === 0 ? 1 : 0);
  mustStillList(before);
};

const turn = (heading: Heading, isThere: boolean) => {
  if (has(page, heading) === isThere) return;
  page = listedOf(
    heading === "a" ? isThere : has(page, "a"),
    heading === "b" ? isThere : has(page, "b"),
  );
};

export const appearA = () => turn("a", true);
export const appearB = () => turn("b", true);
export const leaveA = () => turn("a", false);
export const leaveB = () => turn("b", false);

const press = (at: Place) => {
  if (at >= headingsIn(shown).length) return;
  focus = nameAt(shown, read, at);
  const topBefore = top;
  const node = read ? nodeOf(shown, at, page) : "gone";
  if (node !== "gone") scrollTo(positionOf(node));
  if (!read && top !== topBefore) throw new Error("aPressBeforeTheReadingScrollsNothing");
  const heading = headingsIn(shown)[at];
  if (!read || !has(page, heading)) return;
  if (top !== positionOf(heading)) throw new Error("aPressBringsItsHeadingToTheTop");
  const everyHeadingIsThere = headingsIn(shown).every((each) => has(page, each));
  if (top !== topBefore && everyHeadingIsThere && active !== at + 1) {
    throw new Error("aPressMakesTheHeadingAtTheTopActive");
  }
};

export const pressFirst = () => {
  const before = shown;
  press(0);
  mustStillList(before);
};

export const pressSecond = () => {
  const before = shown;
  press(1);
  mustStillList(before);
};

export const nothingIsActiveBeforeTheHeadingsAreRead = () => read || active === 0;

export const oneControlIsActiveOnceAnyHeadingIsRead = () =>
  !read || shown === "none" || active !== 0;

export const theFocusIsOnAControlThatShows = () =>
  focus === "nothing" || headingsIn(shown).some((_, at) => nameAt(shown, read, at) === focus);

type Before = { page: Listed; shown: Listed; active: number; focus: string; read: boolean };

export const thePageAloneChangesNothingShown = TLA.always(
  (before: Before) =>
    before.page === page ||
    (before.shown === shown && before.active === active && before.focus === focus),
);

export const onlyReadingChangesTheControls = TLA.always(
  (before: Before) => before.shown === shown || (read && shown === page),
);
