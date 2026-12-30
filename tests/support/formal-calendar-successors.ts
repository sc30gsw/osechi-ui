import {
  calendarAfter,
  type CalendarEvent,
  type CalendarPage,
} from "#/packages/dates/src/internal-calendar.ts";
import { focusAfterLevel, hasLevelAbove } from "#/packages/dates/src/internal-calendar-levels.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  numberIn,
  recordIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

type Level = CalendarPage["level"];
type Shown = { readonly level: Level; readonly date: number };

const where = "Calendar";
const nowhere = -1;
const bounds = { first: 119, last: 122 } as const;
const columns = 2;
const pagesPerPress = 1;
const levels = ["month", "year", "decade"] as const;
const monthsIn = { month: 1, year: 12, decade: 120 } as const;
const months = [119, 120, 121, 122] as const;
const years = [108, 120] as const;
const nothing: TlaValue = { by: "none", level: "none", date: nowhere, told: "nothing" };

const jumps = {
  yearBack: { kind: "jump", to: "previous", period: "year" },
  yearOn: { kind: "jump", to: "next", period: "year" },
  decadeBack: { kind: "jump", to: "previous", period: "decade" },
  decadeOn: { kind: "jump", to: "next", period: "decade" },
} as const satisfies Readonly<Record<string, CalendarEvent>>;

function levelIn(value: TlaValue): Level {
  const named = stringIn(value, where);
  const level = levels.find((each) => each === named);
  if (level === undefined) throw new Error(`${where}: ${named} is no level.`);
  return level;
}

function dateOf(month: number): string {
  const year = 2010 + Math.floor(month / 12);
  return `${year}-${String((month % 12) + 1).padStart(2, "0")}-01`;
}

function numberOf(date: string): number {
  const [year, month] = date.split("-").map(Number);
  return (year - 2010) * 12 + month - 1;
}

const pageOf = (month: number, level: Level) => Math.floor(month / monthsIn[level]);

function canTurn(to: "previous" | "next", shown: Shown): boolean {
  const page = pageOf(shown.date, shown.level);
  return to === "previous"
    ? page > pageOf(bounds.first, shown.level)
    : page + columns - 1 < pageOf(bounds.last, shown.level);
}

const columnOf = (focus: string) =>
  focus.startsWith("label_") ? Number(focus.slice("label_".length)) - 1 : undefined;

export function calendarSuccessors(
  vars: Vars,
  step = calendarAfter,
  placed = focusAfterLevel,
): Successor[] {
  const shown: Shown = { level: levelIn(vars.level), date: numberIn(vars.date, where) };
  const focus = stringIn(vars.focus, where);
  const isHeldByTheApp = stringIn(vars.holder, where) === "app";
  const rules = {
    minLevel: levelIn(vars.lowest),
    maxLevel: levelIn(vars.highest),
    minDate: dateOf(bounds.first),
    maxDate: dateOf(bounds.last),
    numberOfColumns: columns,
    columnsToScroll: pagesPerPress,
  };
  const asked = recordIn(vars.asked, where);
  const askedLevel = stringIn(asked.level, where);
  const askedDate = numberIn(asked.date, where);

  const focusOn = (held: string, next: Shown): string => {
    if (held === "outside") return held;
    if (next.level !== shown.level) {
      const labels = hasLevelAbove(next.level, rules.maxLevel) ? columns : 0;
      const target = placed(columnOf(held), labels);
      return target.on === "grid" ? "grid" : `label_${target.column + 1}`;
    }
    if (held === "previous" || held === "next") return canTurn(held, next) ? held : "grid";
    return held;
  };
  const taken = (label: string, event: CalendarEvent, held: string, by = held): Successor => {
    const { level, date, turned, picked } = step(
      { level: shown.level, date: dateOf(shown.date) },
      event,
      rules,
    );
    const period = turned && `${turned.period[0].toUpperCase()}${turned.period.slice(1)}`;
    const next = {
      level: level ?? shown.level,
      date: date === undefined ? shown.date : numberOf(date),
    };
    const hasAsked = level !== undefined || date !== undefined || turned || picked;
    return {
      label,
      to: {
        ...vars,
        ...(isHeldByTheApp ? { focus: held } : { ...next, focus: focusOn(held, next) }),
        asked: {
          by: hasAsked ? by : "none",
          level: level ?? "none",
          date: date === undefined ? nowhere : numberOf(date),
          told: turned ? `${turned.to}${period}` : picked ? `${picked}Select` : "nothing",
        },
      },
    };
  };
  const given = (label: string, next: Shown, held: string): Successor => ({
    label,
    to: { ...vars, ...next, focus: held, asked: nothing },
  });
  const isShown = (month: number) => {
    const pages = pageOf(month, shown.level) - pageOf(shown.date, shown.level);
    return pages >= 0 && pages < columns;
  };
  const picks = { month: [], year: months, decade: years }[shown.level];
  const pickLabel = shown.level === "year" ? "month" : "year";

  return [
    ...(hasLevelAbove(shown.level, rules.maxLevel)
      ? ["label_1", "label_2"].map((label) => taken(label, { kind: "rise" }, label))
      : []),
    ...(["previous", "next"] as const)
      .filter((to) => canTurn(to, shown))
      .map((to) => taken(to, { kind: "turn", to }, to)),
    ...picks.flatMap((month, at) =>
      isShown(month)
        ? [
            taken(
              `${pickLabel}(${at + 1})`,
              { kind: "pick", date: dateOf(month) },
              "grid",
              pickLabel,
            ),
          ]
        : [],
    ),
    ...(focus === "outside"
      ? [{ label: "enter", to: { ...vars, focus: "grid" } }]
      : [
          { label: "leave", to: { ...vars, focus: "outside" } },
          ...Object.entries(jumps).map(([label, event]) => taken(label, event, focus, "key")),
          ...(shown.level === "month" ? [taken("yearsKey", { kind: "rise" }, focus, "key")] : []),
        ]),
    ...(isHeldByTheApp && (askedLevel !== "none" || askedDate !== nowhere)
      ? [
          (() => {
            const next = {
              level: askedLevel === "none" ? shown.level : levelIn(askedLevel),
              date: askedDate === nowhere ? shown.date : askedDate,
            };
            return given("accept", next, focusOn(focus, next));
          })(),
        ]
      : []),
    ...(isHeldByTheApp
      ? levels
          .slice(levels.indexOf(rules.minLevel), levels.indexOf(rules.maxLevel) + 1)
          .filter((level) => level !== shown.level)
          .map((level) => {
            const next = { level, date: shown.date };
            return given(`giveLevel("${level}")`, next, focusOn(focus, next));
          })
      : []),
  ];
}
