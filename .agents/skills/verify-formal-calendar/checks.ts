import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.calendar;
const kernel = "packages/dates/src/internal-calendar.ts";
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

const refused = (broken: Break & { readonly saying: string }) =>
  ({
    name: broken.name,
    why: broken.why,
    edits: [{ file: model, replace: broken.replace, with: broken.with }],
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
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
    disagrees({
      name: "the focus of the second label goes to the first",
      why: "Each label hands the focus to the one of its own column.",
      replace: "column: Math.min(column, labels - 1)",
      with: "column: 0",
    }),
    refused({
      name: "the model lets y pass the highest level",
      why: "A calendar never shows a level above maxLevel.",
      replace: "  /\\ IF HasLabel(level)\n       THEN Ask(\"year\"",
      with: "  /\\ IF TRUE\n       THEN Ask(\"year\"",
      saying: "Invariant theLevelIsBetweenTheLowestAndTheHighest is violated",
    }),
    refused({
      name: "the model keeps the focus on a label that is no button",
      why: "At the highest level the label is text, so the focus must go to the grid.",
      replace: "IF held \\in Labels /\\ HasLabel(at) THEN held",
      with: "IF held \\in Labels THEN held",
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
      replace: "PickedAt(at, day) == IF at = level THEN date ELSE day",
      with: "PickedAt(at, day) == day",
      saying: "Action property aPickThatStaysAtItsLevelKeepsTheDate is violated",
    }),
    refused({
      name: "the model keeps the focus on a disabled arrow",
      why: "A browser takes the focus off a button that becomes disabled, so the focus must go to the grid.",
      replace: "IF CanTurn(held, at, day) THEN held ELSE \"grid\"",
      with: "held",
      saying: "Invariant aTurnButtonHasFocusOnlyWhileItIsEnabled is violated",
    }),
    refused({
      name: "the model turns past the bounds",
      why: "An arrow is disabled at the first and at the last page.",
      replace: "  /\\ CanTurn(turn, level, date)\n",
      with: "  /\\ date \\in 0..400\n",
      saying: "Invariant aPageThatTheUserReachesHoldsADateInTheBounds is violated",
    }),
    refused({
      name: "the model writes the level and the date that the app holds",
      why: "A request changes what the app holds only when the app takes it.",
      replace: "  /\\ IF holder = \"calendar\"\n       THEN /\\ level' = at",
      with: "  /\\ IF TRUE\n       THEN /\\ level' = at",
      saying: "Action property whatTheAppHoldsChangesOnlyFromTheApp is violated",
    }),
    refused({
      name: "the model does not take the date it asks for",
      why: "A calendar that holds its own page shows what it asks for.",
      replace: "            /\\ date' = day\n",
      with: "            /\\ date' = date\n",
      saying: "Action property aCalendarThatHoldsItsOwnTakesWhatItAsksFor is violated",
    }),
    refused({
      name: "the model leads from the days to the years",
      why: "A label goes one level up, from the days to the months.",
      replace: "IF at = \"month\" THEN \"year\" ELSE \"decade\"",
      with: "\"decade\"",
      saying: "Action property aLabelLeadsOneLevelUpAndKeepsTheDate is violated",
    }),
    refused({
      name: "the model leads from a year to the days",
      why: "A year shows its months, one level down.",
      replace: "Ask(Clamped(\"year\"), PickedAt(",
      with: "Ask(Clamped(\"month\"), PickedAt(",
      saying: "Action property aPickLeadsOneLevelDownUnlessItIsTheLowest is violated",
    }),
    refused({
      name: "the model changes the level with a turn",
      why: "An arrow turns the page of the level it is on.",
      replace: "Ask(level, date + Onward(turn) * Scroll * Size(level), Told",
      with: "Ask(highest, date + Onward(turn) * Scroll * Size(level), Told",
      saying: "Action property aTurnKeepsTheLevel is violated",
    }),
    refused({
      name: "the model lets a year key pass the first date by a month",
      why: "A year key stops at the first allowed date.",
      replace: "CASE day < MinDate -> MinDate\n",
      with: "CASE day < MinDate -> MinDate - 1\n",
      saying: "Action property aKeyNeverLeavesTheBounds is violated",
    }),
    refused({
      name: "the model hands the focus of a label to the grid",
      why: "The label that was pressed hands the focus to the label that takes its place.",
      replace: "IF held \\in Labels /\\ HasLabel(at) THEN held ELSE \"grid\"",
      with: "\"grid\"",
      saying: "Action property aPressedLabelHandsFocusToTheLabelOfItsColumn is violated",
    }),
    refused({
      name: "the model drops the focus of the grid when a key changes the date",
      why: "Only the user ends the focus.",
      replace: "    [] OTHER -> held\n\nInit",
      with: "    [] OTHER -> IF day # date THEN \"outside\" ELSE held\n\nInit",
      saying: "Action property focusLeavesOnlyWithTheUser is violated",
    }),
    refused({
      name: "the model takes the focus from elsewhere",
      why: "A page that the app gives while the user is elsewhere must not move the focus.",
      replace: "  CASE held = \"outside\" -> \"outside\"\n    [] at",
      with: "  CASE held = \"outside\" -> \"grid\"\n    [] at",
      saying: "Action property theCalendarNeverTakesFocusFromElsewhere is violated",
    }),
    refused({
      name: "the model gives the focus a place that it does not have",
      why: "A name written wrong in the model must fail its own rule.",
      replace: "  /\\ focus' = \"grid\"\n",
      with: "  /\\ focus' = \"table\"\n",
      saying: "Invariant theStateIsTyped is violated",
    }),
  ],
});
