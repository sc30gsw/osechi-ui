import { TLA } from "tla";
import {
  clampLevel,
  focusAfterLevel,
  hasLevelAbove,
} from "#/packages/dates/src/internal-calendar-levels.ts";

type Turn = "previous" | "next";
type Level = "month" | "year" | "decade";
type Place = "outside" | "grid" | "label_1" | "label_2" | Turn;
type Control = "none" | "label_1" | "label_2" | Turn | "month" | "year" | "key";
type Told =
  | "nothing"
  | "monthSelect"
  | "yearSelect"
  | "previousMonth"
  | "previousYear"
  | "previousDecade"
  | "nextMonth"
  | "nextYear"
  | "nextDecade";
type Asked = { by: Control; level: Level | "none"; date: number; told: Told };
type Shown = { level: Level; date: number; focus: Place; asked: Asked };

const levels = ["month", "year", "decade"] as const;
const months = { 1: 119, 2: 120, 3: 121, 4: 122 } as const;
const years = { 1: 108, 2: 120 } as const;
const bounds = { first: 119, last: 122 } as const;
const columns = 2;
const pagesPerTurn = { previous: -1, next: 1 } as const;
const monthsPerPeriod = { month: 1, year: 12, decade: 120 } as const;
const nowhere = -1;
const turned = {
  previous: { month: "previousMonth", year: "previousYear", decade: "previousDecade" },
  next: { month: "nextMonth", year: "nextYear", decade: "nextDecade" },
} as const;

let lowest!: Level;
let highest!: Level;
let holder!: "calendar" | "app";
let level!: Level;
let date = 120;
let focus: Place = "outside";
let asked: Asked = { by: "none", level: "none", date: nowhere, told: "nothing" };

const rank = (at: Level) => levels.indexOf(at);

if (rank(highest) < rank(lowest) || level !== lowest) process.exit();

const pageOf = (day: number, at: Level) => Math.floor(day / monthsPerPeriod[at]);
const canTurn = (turn: Turn, at: Level, day: number) =>
  turn === "previous"
    ? pageOf(day, at) > pageOf(bounds.first, at)
    : pageOf(day, at) + columns - 1 < pageOf(bounds.last, at);
const isLabel = (held: Place) => held === "label_1" || held === "label_2";
const isTurn = (held: Place | Control): held is Turn => held === "previous" || held === "next";
const columnOf = (held: Place) => (isLabel(held) ? (held === "label_1" ? 0 : 1) : undefined);

const focusAt = (held: Place, at: Level, day: number): Place => {
  if (held === "outside") return held;
  if (at !== level) {
    const target = focusAfterLevel(columnOf(held), hasLevelAbove(at, highest) ? columns : 0);
    if (target.on === "grid") return "grid";
    return target.column === 0 ? "label_1" : "label_2";
  }
  return isTurn(held) && !canTurn(held, at, day) ? "grid" : held;
};

const show = (at: Level, day: number, held: Place) => {
  focus = focusAt(held, at, day);
  level = at;
  date = day;
};

const ask = (at: Level, day: number, told: Told, by: Control, held: Place) => {
  asked = { by, level: at === level ? "none" : at, date: day === date ? nowhere : day, told };
  if (holder === "calendar") show(at, day, held);
  else focus = held;
};

const levelAbove = () => (level === "month" ? "year" : "decade");

const press = (at: "label_1" | "label_2") => {
  if (hasLevelAbove(level, highest)) ask(levelAbove(), date, "nothing", at, at);
};

export const label_1 = () => press("label_1");

export const label_2 = () => press("label_2");

const turn = (to: Turn) => {
  if (!canTurn(to, level, date)) return;
  ask(level, date + pagesPerTurn[to] * monthsPerPeriod[level], turned[to][level], to, to);
};

export const previous = () => turn("previous");

export const next = () => turn("next");

const pick = (picked: "month" | "year", day: number) => {
  const shownAt = picked === "month" ? "year" : "decade";
  const pages = pageOf(day, shownAt) - pageOf(date, shownAt);
  if (level !== shownAt || pages < 0 || pages >= columns) return;
  const at = clampLevel(picked, lowest, highest);
  const told = picked === "month" ? "monthSelect" : "yearSelect";
  ask(at, at === level ? date : day, told, picked, "grid");
};

export const month = (place: 1 | 2 | 3 | 4) => pick("month", months[place]);

export const year = (place: 1 | 2) => pick("year", years[place]);

const jump = (to: Turn, period: "year" | "decade") => {
  if (focus === "outside") return;
  const day = date + pagesPerTurn[to] * monthsPerPeriod[period];
  const landed = Math.max(bounds.first, Math.min(bounds.last, day));
  if ((landed - date) * pagesPerTurn[to] > 0) ask(level, landed, turned[to][period], "key", focus);
  else asked = { by: "none", level: "none", date: nowhere, told: "nothing" };
};

export const yearBack = () => jump("previous", "year");

export const yearOn = () => jump("next", "year");

export const decadeBack = () => jump("previous", "decade");

export const decadeOn = () => jump("next", "decade");

export const yearsKey = () => {
  if (focus === "outside" || level !== "month") return;
  if (hasLevelAbove(level, highest)) ask("year", date, "nothing", "key", focus);
  else asked = { by: "none", level: "none", date: nowhere, told: "nothing" };
};

export const enter = () => {
  if (focus === "outside") focus = "grid";
};

export const leave = () => {
  if (focus !== "outside") focus = "outside";
};

const give = (at: Level, day: number) => {
  show(at, day, focus);
  asked = { by: "none", level: "none", date: nowhere, told: "nothing" };
};

export const accept = () => {
  if (holder !== "app" || (asked.level === "none" && asked.date === nowhere)) return;
  give(asked.level === "none" ? level : asked.level, asked.date === nowhere ? date : asked.date);
};

export const giveLevel = (at: Level) => {
  if (holder !== "app" || at === level || rank(at) < rank(lowest) || rank(at) > rank(highest)) {
    return;
  }
  give(at, date);
};

const asksAnew = (before: { asked: Asked }) =>
  before.asked.by !== asked.by ||
  before.asked.level !== asked.level ||
  before.asked.date !== asked.date ||
  before.asked.told !== asked.told;

const showsAnother = (before: Pick<Shown, "level" | "date">) =>
  before.level !== level || before.date !== date;

export const theLevelIsBetweenTheLowestAndTheHighest = () =>
  rank(lowest) <= rank(level) && rank(level) <= rank(highest);

export const aLabelHasFocusOnlyWhileItIsAButton = () => !isLabel(focus) || level !== highest;

export const aTurnButtonHasFocusOnlyWhileItIsEnabled = () =>
  !isTurn(focus) || canTurn(focus, level, date);

export const aPageThatTheUserReachesHoldsADateInTheBounds = () =>
  holder === "app" ||
  (pageOf(date, level) <= pageOf(bounds.last, level) &&
    pageOf(date, level) + columns - 1 >= pageOf(bounds.first, level));

export const whatTheAppHoldsChangesOnlyFromTheApp = TLA.always(
  (before: Pick<Shown, "level" | "date">) =>
    holder === "calendar" || !showsAnother(before) || asked.by === "none",
);

export const aCalendarThatHoldsItsOwnTakesWhatItAsksFor = TLA.always(
  (before: Pick<Shown, "level" | "date">) =>
    holder === "app" ||
    (level === (asked.level === "none" ? before.level : asked.level) &&
      date === (asked.date === nowhere ? before.date : asked.date)),
);

export const aLabelLeadsOneLevelUpAndKeepsTheDate = TLA.always(
  (before: Pick<Shown, "level" | "asked">) =>
    !asksAnew(before) ||
    !(asked.by === "label_1" || asked.by === "label_2" || asked.told === "nothing") ||
    asked.by === "none" ||
    (asked.date === nowhere &&
      asked.level !== "none" &&
      rank(asked.level) === rank(before.level) + 1),
);

export const aPickLeadsOneLevelDownUnlessItIsTheLowest = TLA.always(
  (before: Pick<Shown, "level" | "asked">) =>
    !asksAnew(before) ||
    !(asked.by === "month" || asked.by === "year") ||
    (before.level === lowest
      ? asked.level === "none"
      : asked.level !== "none" && rank(asked.level) === rank(before.level) - 1),
);

export const aPickThatStaysAtItsLevelKeepsTheDate = () =>
  !(asked.by === "month" || asked.by === "year") ||
  asked.level !== "none" ||
  asked.date === nowhere;

export const aPickHandsFocusToTheGrid = TLA.always(
  (before: Pick<Shown, "asked">) =>
    holder === "app" ||
    !asksAnew(before) ||
    !(asked.by === "month" || asked.by === "year") ||
    focus === "grid",
);

export const aTurnKeepsTheLevel = () =>
  !(isTurn(asked.by) || (asked.by === "key" && asked.told !== "nothing")) || asked.level === "none";

export const aKeyNeverLeavesTheBounds = () =>
  asked.by !== "key" ||
  asked.date === nowhere ||
  (asked.date >= bounds.first && asked.date <= bounds.last);

export const aPressedLabelHandsFocusToTheLabelOfItsColumn = TLA.always(
  (before: Pick<Shown, "asked">) =>
    holder === "app" ||
    !asksAnew(before) ||
    !(asked.by === "label_1" || asked.by === "label_2") ||
    focus === (level === highest ? "grid" : asked.by),
);

export const focusLeavesOnlyWithTheUser = TLA.always(
  (before: Shown) =>
    before.focus === "outside" ||
    focus !== "outside" ||
    !(showsAnother(before) || asksAnew(before)),
);

export const theCalendarNeverTakesFocusFromElsewhere = TLA.always(
  (before: Shown) =>
    before.focus !== "outside" ||
    focus === "outside" ||
    !(showsAnother(before) || asksAnew(before)) ||
    !(asked.by === "none" || asked.by === "key"),
);
