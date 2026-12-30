import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/calendar/Calendar.tla.ts";
const kernel = "packages/dates/src/internal-calendar.ts";
const levels = "packages/dates/src/internal-calendar-levels.ts";
const pages = "packages/dates/src/internal-pages.ts";
const differential = "tests/formal-calendar-differential.test.ts";
const replay =
  "the Calendar model takes, from each state it reaches, the level, the date, the callback and the focus that the kernel in packages/dates/src/internal-calendar.ts gives for a label, a pick, a turn and a key";

type Break = {
  readonly name: string;
  readonly why: string;
  readonly replace: string;
  readonly with: string;
};

const refused = (broken: Break & { readonly saying: string; readonly file?: string }) =>
  ({
    name: broken.name,
    why: broken.why,
    edits: [{ file: broken.file ?? model, replace: broken.replace, with: broken.with }],
    steps: [
      {
        run: { tool: "tlc", model },
        expect: { fail: [{ file: model, saying: broken.saying }] },
      },
    ],
  }) as const;

const disagrees = (broken: Break & { readonly file?: string }) =>
  ({
    name: broken.name,
    why: broken.why,
    edits: [{ file: broken.file ?? kernel, replace: broken.replace, with: broken.with }],
    steps: [
      {
        run: { tool: "vitest", files: [differential] },
        expect: { fail: [{ file: differential, test: replay }] },
      },
    ],
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    disagrees({
      name: "a pick ignores the lowest level",
      why: "A month picked while minLevel is year stays at the months.",
      replace: "    const asked = clampLevel(level, rules.minLevel, rules.maxLevel);",
      with: "    const asked = level;",
    }),
    disagrees({
      name: "a year key passes the bounds",
      why: "A year key stops at the first and at the last allowed date.",
      file: pages,
      replace: "  const landed = toDateString(clampDate(pages.minDate, pages.maxDate, turned));",
      with: "  const landed = turned;",
    }),
    disagrees({
      name: "a year key that stays in its month asks for the bound",
      why: "At the month of the bound the key does nothing, as the page would not change.",
      file: pages,
      replace: '"month") * pagesPerTurn[jump.to] > 0',
      with: '"month") * pagesPerTurn[jump.to] >= 0',
    }),
    refused({
      name: "the focus of the second label goes to the first",
      why: "Each label hands the focus to the one of its own column.",
      file: levels,
      replace: "column: Math.min(column, labels - 1)",
      with: "column: 0",
      saying: "Action property aPressedLabelHandsFocusToTheLabelOfItsColumn is violated",
    }),
    refused({
      name: "the model lets y pass the highest level",
      why: "A calendar never shows a level above maxLevel.",
      replace: "  if (hasLevelAbove(level, highest)) ask(\"year\", date, \"nothing\", \"key\", focus);",
      with: "  if (focus !== \"outside\") ask(\"year\", date, \"nothing\", \"key\", focus);",
      saying: "Invariant theLevelIsBetweenTheLowestAndTheHighest is violated",
    }),
    refused({
      name: "the model keeps the focus on a label that is no button",
      why: "At the highest level the label is text, so the focus must go to the grid.",
      replace: "hasLevelAbove(at, highest) ? columns : 0",
      with: "columns",
      saying: "Invariant aLabelHasFocusOnlyWhileItIsAButton is violated",
    }),
    disagrees({
      name: "a pick at the lowest level turns the pages",
      why: "A month picked where the days are left out keeps the years shown.",
      replace: "level === undefined || event.date === page.date",
      with: "event.date === page.date",
    }),
    refused({
      name: "the model turns the pages for a pick at the lowest level",
      why: "A month picked where the days are left out keeps the years shown.",
      replace: "at === level ? date : day, told",
      with: "day, told",
      saying: "Invariant aPickThatStaysAtItsLevelKeepsTheDate is violated",
    }),
    refused({
      name: "the model keeps the focus on a disabled arrow",
      why: "A browser takes the focus off a button that becomes disabled, so the focus must go to the grid.",
      replace: "isTurn(held) && !canTurn(held, at, day) ? \"grid\" : held",
      with: "held",
      saying: "Invariant aTurnButtonHasFocusOnlyWhileItIsEnabled is violated",
    }),
    refused({
      name: "a pick hands the focus to the first label",
      why: "After a month or a year is picked the arrow keys go on in the grid that shows.",
      replace: 'told, picked, "grid");',
      with: 'told, picked, holder === "app" || at === level ? "grid" : "label_1");',
      saying: "Action property aPickHandsFocusToTheGrid is violated",
    }),
    refused({
      name: "the model turns past the bounds",
      why: "An arrow is disabled at the first and at the last page.",
      replace: "  if (!canTurn(to, level, date)) return;",
      with: '  if (holder === "app" ? !canTurn(to, level, date) : date < 0 || date > 400) return;',
      saying: "Invariant aPageThatTheUserReachesHoldsADateInTheBounds is violated",
    }),
    refused({
      name: "the model writes the level and the date that the app holds",
      why: "A request changes what the app holds only when the app takes it.",
      replace: "  if (holder === \"calendar\") show(at, day, held);",
      with: "  if (holder === \"calendar\" || at !== level) show(at, day, held);",
      saying: "Action property whatTheAppHoldsChangesOnlyFromTheApp is violated",
    }),
    refused({
      name: "the model does not take the date it asks for",
      why: "A calendar that holds its own page shows what it asks for.",
      replace: "if (holder === \"calendar\") show(at, day, held);",
      with: "if (holder === \"calendar\") show(at, date, held);",
      saying: "Action property aCalendarThatHoldsItsOwnTakesWhatItAsksFor is violated",
    }),
    refused({
      name: "the model leads from the days to the years",
      why: "A label goes one level up, from the days to the months.",
      replace: "const levelAbove = () => (level === \"month\" ? \"year\" : \"decade\");",
      with: "const levelAbove = () => \"decade\" as const;",
      saying: "Action property aLabelLeadsOneLevelUpAndKeepsTheDate is violated",
    }),
    refused({
      name: "the model leads from a year to the days",
      why: "A year shows its months, one level down.",
      replace: "clampLevel(picked, lowest, highest)",
      with: "clampLevel(\"month\", lowest, highest)",
      saying: "Action property aPickLeadsOneLevelDownUnlessItIsTheLowest is violated",
    }),
    refused({
      name: "the model changes the level with a turn",
      why: "An arrow turns the page of the level it is on.",
      replace: "  ask(level, date + pagesPerTurn",
      with: "  ask(highest, date + pagesPerTurn",
      saying: "Invariant aTurnKeepsTheLevel is violated",
    }),
    refused({
      name: "the model lets a year key pass the first date by a month",
      why: "A year key stops at the first allowed date.",
      replace: "Math.max(bounds.first, ",
      with: "Math.max(bounds.first - 1, ",
      saying: "Invariant aKeyNeverLeavesTheBounds is violated",
    }),
    refused({
      name: "the model hands the focus of a label to the grid",
      why: "The label that was pressed hands the focus to the label that takes its place.",
      replace: "if (target.on === \"grid\") return \"grid\";",
      with: "if (target.on === \"grid\" || level !== at) return \"grid\";",
      saying: "Action property aPressedLabelHandsFocusToTheLabelOfItsColumn is violated",
    }),
    refused({
      name: "the model drops the focus of the grid when a key changes the date",
      why: "Only the user ends the focus.",
      replace: "isTurn(held) && !canTurn(held, at, day) ? \"grid\" : held",
      with: "day === date ? held : \"outside\"",
      saying: "Action property focusLeavesOnlyWithTheUser is violated",
    }),
    refused({
      name: "the model takes the focus from elsewhere",
      why: "A page that the app gives while the user is elsewhere must not move the focus.",
      replace: "  if (held === \"outside\") return held;",
      with: "  if (held === \"outside\") return \"grid\";",
      saying: "Action property theCalendarNeverTakesFocusFromElsewhere is violated",
    }),
  ],
});
