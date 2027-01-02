import type { JSX } from "@solidjs/web";
import type { CalendarLevel, CalendarProps } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { expect, fn, type userEvent, within } from "storybook/test";
import { headerNames } from "#/header-names.ts";

export type Played = {
  canvas: ReturnType<typeof within>;
  userEvent: ReturnType<typeof userEvent.setup>;
};

type YearsArgs = Pick<
  CalendarProps,
  | "ariaLabels"
  | "columnsToScroll"
  | "date"
  | "defaultDate"
  | "enableKeyboardNavigation"
  | "fullWidth"
  | "getYearControlProps"
  | "headerControlsOrder"
  | "locale"
  | "nextIcon"
  | "nextLabel"
  | "numberOfColumns"
  | "onDateChange"
  | "onNextDecade"
  | "onPreviousDecade"
  | "onYearMouseEnter"
  | "onYearSelect"
  | "previousIcon"
  | "previousLabel"
  | "size"
  | "withCellSpacing"
  | "yearsListFormat"
  | "decadeLabelFormat"
>;

type PagesArgs = YearsArgs &
  Pick<
    CalendarProps,
    | "getMonthControlProps"
    | "monthsListFormat"
    | "onMonthMouseEnter"
    | "onMonthSelect"
    | "onNextYear"
    | "onPreviousYear"
    | "withNativeLevelSelect"
    | "yearLabelFormat"
    | "yearsSelectRange"
  >;

type LevelArgs<Level extends CalendarLevel> = {
  defaultLevel?: Level;
  level?: Level;
  maxLevel?: Level;
  onLevelChange?: (level: Level) => void;
};

type MonthsArgs = PagesArgs & LevelArgs<Exclude<CalendarLevel, "month">>;

type CalendarArgs = PagesArgs &
  LevelArgs<CalendarLevel> &
  Pick<
    CalendarProps,
    | "excludeDate"
    | "firstDayOfWeek"
    | "getDayAriaLabel"
    | "getDayProps"
    | "hideOutsideDates"
    | "hideWeekdays"
    | "highlightToday"
    | "minLevel"
    | "monthLabelFormat"
    | "onNextMonth"
    | "onPreviousMonth"
    | "renderDay"
    | "weekdayFormat"
    | "weekendDays"
    | "withWeekNumbers"
  >;

type StoryOf<Args> = {
  args?: Args;
  render?: (args: Args) => JSX.Element;
  play: (played: Played) => Promise<void>;
};

const told = fn();

function focusedElement(): HTMLElement {
  const { activeElement } = document;
  if (!(activeElement instanceof HTMLElement)) throw new Error("Nothing has the focus.");
  return activeElement;
}

export async function expectPlainPage(canvas: Played["canvas"]): Promise<void> {
  await expect(canvas.getByRole("button", { name: "Previous" })).toBeEnabled();
  await expect(canvas.getByRole("button", { name: "Next" })).toBeEnabled();
  await expect(canvas.queryByRole("combobox")).toBeNull();
  await expect(canvas.getByRole("grid").getBoundingClientRect().width).toBeLessThan(300);
  await expect(canvas.getAllByRole("cell").at(-1)).toHaveStyle({ padding: "0.5px" });
}

function pagesStoriesOf(Shown: (props: YearsArgs) => JSX.Element) {
  return {
    fullWidth: {
      args: { fullWidth: true },
      render: (args) => (
        <div style={{ width: "560px" }}>
          <Shown {...args} />
        </div>
      ),
      play: async ({ canvas }) => {
        await expect(canvas.getByRole("grid").getBoundingClientRect().width).toBe(560);
      },
    },
    noCellSpacing: {
      args: { withCellSpacing: false },
      play: async ({ canvas }) => {
        await expect(canvas.getAllByRole("cell").at(-1)).toHaveStyle({ padding: "0px" });
      },
    },
    namedArrows: {
      args: {
        ariaLabels: { nextYear: "Onward", nextDecade: "Onward" },
        previousLabel: "Back",
        nextLabel: "On",
        previousIcon: "«",
        nextIcon: "»",
        headerControlsOrder: ["level", "previous", "next"],
      },
      play: async ({ canvas }) => {
        const back = canvas.getByRole("button", { name: "Back" });
        await expect(back).toHaveTextContent("«");
        await expect(back.previousElementSibling).toHaveTextContent("20");
        await expect(canvas.getByRole("button", { name: "Onward" })).toHaveTextContent("»");
      },
    },
    large: {
      args: { size: "lg" },
      play: async ({ canvas }) => {
        await expect(canvas.getByRole("button", { name: "Next" })).toHaveStyle({ height: "48px" });
      },
    },
  } satisfies Readonly<Record<string, StoryOf<YearsArgs>>>;
}

function turnsStoriesOf(
  Shown: (props: PagesArgs & Required<Pick<MonthsArgs, "defaultLevel">>) => JSX.Element,
) {
  return {
    everyTurn: {
      args: {
        onNextYear: (date) => told(`next year ${date}`),
        onPreviousYear: (date) => told(`previous year ${date}`),
        onNextDecade: (date) => told(`next decade ${date}`),
        onPreviousDecade: (date) => told(`previous decade ${date}`),
      },
      render: (args) => (
        <For each={["year", "decade"] as const}>
          {(level) => <Shown {...args} defaultLevel={level} />}
        </For>
      ),
      play: async ({ canvas, userEvent }) => {
        told.mockClear();
        for (const name of ["Next", "Previous"]) {
          for (const button of canvas.getAllByRole("button", { name }))
            await userEvent.click(button);
        }
        await expect(told.mock.calls.flat()).toEqual([
          "next year 2027-03-14",
          "next decade 2036-03-14",
          "previous year 2026-03-14",
          "previous decade 2026-03-14",
        ]);
      },
    },
  } satisfies Readonly<Record<string, StoryOf<PagesArgs>>>;
}

export function yearPagesStoriesOf(Shown: (props: MonthsArgs) => JSX.Element) {
  return {
    ...pagesStoriesOf(Shown),
    ...turnsStoriesOf(Shown),
    heldPage: {
      render: (args) => {
        const [level, setLevel] = createSignal<MonthsArgs["level"]>("year");
        const [date, setDate] = createSignal("2026-03-14");
        return (
          <>
            <Shown
              {...args}
              level={level()}
              onLevelChange={(next) => setLevel(next)}
              date={date()}
              onDateChange={(next) => setDate(next)}
            />
            <output>{`${level()} of ${date()}`}</output>
          </>
        );
      },
      play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Next" }));
        await expect(canvas.getByRole("status")).toHaveTextContent("year of 2027-03-14");
        await userEvent.click(canvas.getByRole("button", { name: "2027" }));
        await expect(canvas.getByText("2020 – 2029")).toBeVisible();
        await expect(canvas.getByRole("status")).toHaveTextContent("decade of 2027-03-14");
      },
    },
    everyLevel: {
      render: (args) => (
        <For each={["year", "decade"] as const}>{(level) => <Shown {...args} level={level} />}</For>
      ),
      play: async ({ canvas }) => {
        await expect(canvas.getAllByRole("button", { name: "2026" })).toHaveLength(2);
        await expect(canvas.getAllByText("2020 – 2029")).toHaveLength(1);
      },
    },
    highest: {
      args: { maxLevel: "year" },
      play: async ({ canvas }) => {
        await expect(canvas.getByText("2026")).toBeVisible();
        await expect(canvas.queryByRole("button", { name: "2026" })).toBeNull();
      },
    },
    twoYears: {
      args: { numberOfColumns: 2, columnsToScroll: 1 },
      play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Next" }));
        await expect(canvas.getByRole("button", { name: "2027" })).toBeVisible();
        await expect(canvas.getByRole("button", { name: "2028" })).toBeVisible();
      },
    },
    nativeSelects: {
      args: { withNativeLevelSelect: true, yearsSelectRange: [2024, 2028] },
      play: async ({ canvas, userEvent }) => {
        const year = canvas.getByRole("combobox", { name: "Year" });
        await expect(year.querySelectorAll("option")).toHaveLength(5);
        await userEvent.selectOptions(year, "2028");
        await expect(year).toHaveValue("2028");
      },
    },
  } satisfies Readonly<Record<string, StoryOf<MonthsArgs>>>;
}

export function monthsStoriesOf(Shown: (props: MonthsArgs) => JSX.Element) {
  return {
    ...yearPagesStoriesOf(Shown),
    picks: {
      args: {
        defaultLevel: "decade",
        onYearSelect: (date) => told(`year ${date}`),
        onMonthSelect: (date) => told(`month ${date}`),
        onYearMouseEnter: (event, date) => told(`${event.type} ${date}`),
        onMonthMouseEnter: (event, date) => told(`${event.type} ${date}`),
      },
      play: async ({ canvas, userEvent }) => {
        told.mockClear();
        await userEvent.click(canvas.getByRole("button", { name: "2024" }));
        await userEvent.click(canvas.getByRole("button", { name: "May" }));
        const calls = told.mock.calls.flat();
        await expect(calls.filter((call) => !call.startsWith("mouseenter"))).toEqual([
          "year 2024-01-01",
          "month 2024-05-01",
        ]);
        await expect(calls).toContain("mouseenter 2024-01-01");
        await expect(calls).toContain("mouseenter 2024-05-01");
      },
    },
    defaults: {
      args: {
        defaultLevel: "year",
        maxLevel: "decade",
        fullWidth: false,
        withCellSpacing: true,
        withNativeLevelSelect: false,
        enableKeyboardNavigation: true,
      },
      play: async ({ canvas, userEvent }) => {
        await expectPlainPage(canvas);
        canvas.getByRole("button", { name: "Mar" }).focus();
        await userEvent.keyboard("{Control>}{ArrowDown}{/Control}");
        await expect(canvas.getByRole("button", { name: "Mar" })).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "2027" }));
        await expect(canvas.getByText("2020 – 2029")).toBeVisible();
      },
    },
    noYearKeys: {
      args: { enableKeyboardNavigation: false },
      play: async ({ canvas, userEvent }) => {
        canvas.getByRole("button", { name: "Mar" }).focus();
        await userEvent.keyboard("{Control>}{ArrowDown}{/Control}");
        await expect(canvas.getByRole("button", { name: "2026" })).toBeVisible();
        await userEvent.keyboard("{ArrowRight}");
        await expect(focusedElement()).toHaveTextContent("Apr");
      },
    },
    customControls: {
      args: {
        getMonthControlProps: (date) => ({ disabled: date === "2026-05-01" }),
        getYearControlProps: (date) => ({ disabled: date === "2025-01-01" }),
        yearLabelFormat: "[Year] YYYY",
        monthsListFormat: "MMMM",
        decadeLabelFormat: "YY",
        yearsListFormat: "[y]YY",
      },
      play: async ({ canvas, userEvent }) => {
        await expect(canvas.getByRole("button", { name: "May" })).toBeDisabled();
        await expect(canvas.getByRole("button", { name: "January" })).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Year 2026" }));
        await expect(canvas.getByText("20 – 29")).toBeVisible();
        await expect(canvas.getByRole("button", { name: "y25" })).toBeDisabled();
      },
    },
    japanese: {
      args: { locale: "ja" },
      play: async ({ canvas }) => {
        await expect(canvas.getByRole("button", { name: "3月" })).toBeVisible();
      },
    },
  } satisfies Readonly<Record<string, StoryOf<MonthsArgs>>>;
}

export function yearsStoriesOf(Shown: (props: YearsArgs) => JSX.Element) {
  return {
    ...pagesStoriesOf(Shown),
    defaults: {
      args: { fullWidth: false, withCellSpacing: true, enableKeyboardNavigation: true },
      play: async ({ canvas, userEvent }) => {
        await expectPlainPage(canvas);
        canvas.getByRole("button", { name: "2026" }).focus();
        await userEvent.keyboard("{Control>}{Shift>}{ArrowDown}{/Shift}{/Control}");
        await expect(canvas.getByText("2030 – 2039")).toBeVisible();
      },
    },
    noYearKeys: {
      args: { enableKeyboardNavigation: false },
      play: async ({ canvas, userEvent }) => {
        canvas.getByRole("button", { name: "2026" }).focus();
        await userEvent.keyboard("{Control>}{Shift>}{ArrowDown}{/Shift}{/Control}");
        await expect(canvas.getByText("2020 – 2029")).toBeVisible();
        await userEvent.keyboard("{ArrowRight}");
        await expect(focusedElement()).toHaveTextContent("2027");
      },
    },
    japanese: {
      args: { locale: "ja", yearsListFormat: "MMM YYYY" },
      play: async ({ canvas }) => {
        await expect(canvas.getByRole("button", { name: "1月 2026" })).toBeVisible();
      },
    },
    turnsThePage: {
      args: {
        onNextDecade: (date) => told(`next ${date}`),
        onPreviousDecade: (date) => told(`previous ${date}`),
        onDateChange: (date) => told(date),
      },
      play: async ({ canvas, userEvent }) => {
        told.mockClear();
        await userEvent.click(canvas.getByRole("button", { name: "Next" }));
        await expect(canvas.getByText("2030 – 2039")).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
        await expect(told.mock.calls.flat()).toEqual([
          "next 2036-03-14",
          "2036-03-14",
          "previous 2026-03-14",
          "2026-03-14",
        ]);
      },
    },
    picks: {
      args: {
        onYearSelect: (date) => told(`year ${date}`),
        onYearMouseEnter: (event, date) => told(`${event.type} ${date}`),
        getYearControlProps: (date) => ({ disabled: date === "2025-01-01" }),
      },
      play: async ({ canvas, userEvent }) => {
        told.mockClear();
        await expect(canvas.getByRole("button", { name: "2025" })).toBeDisabled();
        await userEvent.click(canvas.getByRole("button", { name: "2024" }));
        const calls = told.mock.calls.flat();
        await expect(calls).toContain("mouseenter 2024-01-01");
        await expect(calls).toContain("year 2024-01-01");
      },
    },
    heldPage: {
      render: (args) => {
        const [date, setDate] = createSignal("2026-03-14");
        return (
          <>
            <Shown {...args} date={date()} onDateChange={(next) => setDate(next)} />
            <output>{date()}</output>
          </>
        );
      },
      play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Next" }));
        await expect(canvas.getByRole("status")).toHaveTextContent("2036-03-14");
        await expect(canvas.getByText("2030 – 2039")).toBeVisible();
      },
    },
    twoDecades: {
      args: { numberOfColumns: 2, columnsToScroll: 1 },
      play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Next" }));
        await expect(canvas.getByText("2030 – 2039")).toBeVisible();
        await expect(canvas.getByText("2040 – 2049")).toBeVisible();
      },
    },
  } satisfies Readonly<Record<string, StoryOf<YearsArgs>>>;
}

export function calendarStoriesOf(
  Shown: (props: CalendarArgs) => JSX.Element,
  beforeTheDays: readonly string[] = [],
) {
  return {
    ...pagesStoriesOf(Shown),
    ...turnsStoriesOf(Shown),
    defaults: {
      args: {
        defaultLevel: "month",
        minLevel: "month",
        maxLevel: "decade",
        numberOfColumns: 1,
        columnsToScroll: 1,
        enableKeyboardNavigation: true,
        withNativeLevelSelect: false,
        withCellSpacing: true,
        fullWidth: false,
        size: "sm",
        hideOutsideDates: false,
        hideWeekdays: false,
        highlightToday: false,
        withWeekNumbers: false,
      },
      play: async ({ canvas, userEvent }) => {
        const button = (name: string) => canvas.getByRole("button", { name });
        await expectPlainPage(canvas);
        await expect(headerNames(canvas)).toEqual([
          ...beforeTheDays,
          "Mo",
          "Tu",
          "We",
          "Th",
          "Fr",
          "Sa",
          "Su",
        ]);
        await userEvent.click(button("March 2026"));
        await expect(focusedElement()).toBe(button("2026"));
        await userEvent.click(button("2026"));
        await expect(canvas.getByText("2020 – 2029")).toBeVisible();
        await userEvent.click(button("2024"));
        await userEvent.click(button("Feb"));
        await expect(button("February 2024")).toBeVisible();
        await expect(focusedElement().closest("table")).toBe(canvas.getByRole("grid"));
      },
    },
    lowestYear: {
      args: { minLevel: "year" },
      play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
        await expect(canvas.getByRole("button", { name: "Jun" })).toBeVisible();
        await expect(canvas.getByRole("button", { name: "2026" })).toBeVisible();
      },
    },
    picks: {
      args: {
        defaultLevel: "decade",
        onLevelChange: (level) => told(level),
        onYearSelect: (date) => told(`year ${date}`),
        onMonthSelect: (date) => told(`month ${date}`),
        onYearMouseEnter: (event, date) => told(`${event.type} ${date}`),
        onMonthMouseEnter: (event, date) => told(`${event.type} ${date}`),
      },
      play: async ({ canvas, userEvent }) => {
        told.mockClear();
        await userEvent.click(canvas.getByRole("button", { name: "2024" }));
        await userEvent.click(canvas.getByRole("button", { name: "May" }));
        await expect(canvas.getByRole("button", { name: "May 2024" })).toBeVisible();
        const calls = told.mock.calls.flat();
        await expect(calls.filter((call) => !call.startsWith("mouseenter"))).toEqual([
          "year",
          "year 2024-01-01",
          "month",
          "month 2024-05-01",
        ]);
        await expect(calls).toContain("mouseenter 2024-01-01");
        await expect(calls).toContain("mouseenter 2024-05-01");
      },
    },
    turnsThePage: {
      args: {
        onNextMonth: (date) => told(`next ${date}`),
        onPreviousMonth: (date) => told(`previous ${date}`),
        onDateChange: (date) => told(date),
      },
      play: async ({ canvas, userEvent }) => {
        told.mockClear();
        await userEvent.click(canvas.getByRole("button", { name: "Next" }));
        await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
        await expect(canvas.getByRole("button", { name: "March 2026" })).toBeVisible();
        await expect(told.mock.calls.flat()).toEqual([
          "next 2026-04-14",
          "2026-04-14",
          "previous 2026-03-14",
          "2026-03-14",
        ]);
      },
    },
    heldPage: {
      render: (args) => {
        const [level, setLevel] = createSignal<CalendarLevel>("year");
        const [date, setDate] = createSignal("2026-03-14");
        return (
          <>
            <Shown
              {...args}
              level={level()}
              onLevelChange={(next) => setLevel(next)}
              date={date()}
              onDateChange={(next) => setDate(next)}
            />
            <output>{`${level()} of ${date()}`}</output>
          </>
        );
      },
      play: async ({ canvas, userEvent }) => {
        await expect(canvas.getByRole("status")).toHaveTextContent("year of 2026-03-14");
        await userEvent.click(canvas.getByRole("button", { name: "Next" }));
        await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
        await expect(canvas.getByRole("status")).toHaveTextContent("month of 2027-06-01");
        await expect(canvas.getByRole("button", { name: "June 2027" })).toBeVisible();
      },
    },
    everyLevel: {
      render: (args) => (
        <For each={["month", "year", "decade"] as const}>
          {(level) => <Shown {...args} level={level} />}
        </For>
      ),
      play: async ({ canvas }) => {
        await expect(canvas.getByRole("button", { name: "March 2026" })).toBeVisible();
        await expect(canvas.getByRole("button", { name: "Mar" })).toBeVisible();
        await expect(canvas.getByText("2020 – 2029")).toBeVisible();
      },
    },
    lowestAndHighest: {
      args: { minLevel: "year", maxLevel: "year" },
      play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
        await expect(canvas.getByRole("button", { name: "Jun" })).toBeVisible();
        await expect(canvas.getByText("2026")).toBeVisible();
        await expect(canvas.queryByRole("button", { name: "2026" })).toBeNull();
      },
    },
    oneLevel: {
      render: (args) => (
        <For each={["month", "year", "decade"] as const}>
          {(level) => <Shown {...args} minLevel={level} defaultLevel={level} maxLevel={level} />}
        </For>
      ),
      play: async ({ canvas, userEvent }) => {
        await expect(canvas.queryByRole("button", { name: "March 2026" })).toBeNull();
        await userEvent.click(canvas.getByRole("button", { name: "Mar" }));
        await userEvent.click(canvas.getByRole("button", { name: "2024" }));
        await expect(canvas.getByRole("button", { name: "2024" })).toBeVisible();
        await expect(canvas.getAllByRole("grid")).toHaveLength(3);
        await expect(canvas.getByText("2020 – 2029")).toBeVisible();
        await expect(canvas.getByRole("button", { name: "14 March 2026" })).toBeVisible();
      },
    },
    columns: {
      args: { numberOfColumns: 2, columnsToScroll: 1 },
      play: async ({ canvas, userEvent }) => {
        await expect(canvas.getAllByRole("grid")).toHaveLength(2);
        await userEvent.click(canvas.getByRole("button", { name: "Next" }));
        await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
        await expect(canvas.getByRole("button", { name: "May 2026" })).toBeVisible();
      },
    },
    yearKeys: {
      args: { enableKeyboardNavigation: true },
      play: async ({ canvas, userEvent }) => {
        canvas.getByRole("button", { name: "14 March 2026" }).focus();
        await userEvent.keyboard("{Control>}{ArrowDown}{/Control}");
        await expect(canvas.getByRole("button", { name: "March 2027" })).toBeVisible();
        await userEvent.keyboard("{Control>}{Shift>}{ArrowUp}{/Shift}{/Control}");
        await expect(canvas.getByRole("button", { name: "March 2017" })).toBeVisible();
        await userEvent.keyboard("y");
        await expect(canvas.getByRole("button", { name: "2017" })).toBeVisible();
      },
    },
    noYearKeys: {
      args: { enableKeyboardNavigation: false },
      play: async ({ canvas, userEvent }) => {
        canvas.getByRole("button", { name: "14 March 2026" }).focus();
        await userEvent.keyboard("{Control>}{ArrowDown}{/Control}y");
        await expect(canvas.getByRole("button", { name: "March 2026" })).toBeVisible();
        await userEvent.keyboard("{ArrowRight}");
        await expect(focusedElement()).toHaveAccessibleName("15 March 2026");
      },
    },
    nativeSelects: {
      args: { withNativeLevelSelect: true, yearsSelectRange: [2024, 2028] },
      play: async ({ canvas, userEvent }) => {
        const year = canvas.getByRole("combobox", { name: "Year" });
        await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Month" }), "June");
        await userEvent.selectOptions(year, "2028");
        await expect(canvas.getByRole("button", { name: "14 June 2028" })).toBeVisible();
        await expect(year.querySelectorAll("option")).toHaveLength(5);
      },
    },
    named: {
      args: {
        ariaLabels: { monthLevelControl: "Choose a month, March 2026", nextMonth: "Next month" },
        previousLabel: "Back",
        nextLabel: "On",
        previousIcon: "«",
        nextIcon: "»",
        headerControlsOrder: ["level", "previous", "next"],
      },
      play: async ({ canvas }) => {
        const level = canvas.getByRole("button", { name: "Choose a month, March 2026" });
        await expect(
          [...(level.parentElement?.children ?? [])].map((control) =>
            control.getAttribute("aria-label"),
          ),
        ).toEqual(["Choose a month, March 2026", "Back", "Next month"]);
        await expect(canvas.getByRole("button", { name: "Back" })).toHaveTextContent("«");
        await expect(canvas.getByRole("button", { name: "Next month" })).toHaveTextContent("»");
      },
    },
    japanese: {
      args: { locale: "ja" },
      play: async ({ canvas }) => {
        await expect(canvas.getByText("3月 2026")).toBeVisible();
      },
    },
    customControls: {
      args: {
        monthLabelFormat: (month) => <em>{month.slice(0, 7)}</em>,
        getDayProps: (date) => ({ selected: date === "2026-03-14" }),
        getMonthControlProps: (date) => ({ disabled: date === "2026-05-01" }),
        getYearControlProps: (date) => ({ disabled: date === "2025-01-01" }),
        yearLabelFormat: "[Year] YYYY",
        monthsListFormat: "MMMM",
        decadeLabelFormat: "YY",
        yearsListFormat: "[y]YY",
      },
      play: async ({ canvas, userEvent }) => {
        await expect(
          canvas.getByRole("button", { name: "14 March 2026", pressed: true }),
        ).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "2026-03" }));
        await expect(canvas.getByRole("button", { name: "May" })).toBeDisabled();
        await expect(canvas.getByRole("button", { name: "January" })).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Year 2026" }));
        await expect(canvas.getByText("20 – 29")).toBeVisible();
        await expect(canvas.getByRole("button", { name: "y25" })).toBeDisabled();
      },
    },
    customDays: {
      args: {
        firstDayOfWeek: 0,
        weekdayFormat: "ddd",
        weekendDays: [5],
        excludeDate: (date) => date === "2026-03-17",
        renderDay: (date) => (date.endsWith("-15") ? <strong>★</strong> : undefined),
        getDayAriaLabel: (date) => `${Number(date.slice(-2))} on ${date}`,
        hideOutsideDates: true,
        withWeekNumbers: true,
      },
      play: async ({ canvas }) => {
        await expect(headerNames(canvas).slice(0, 2)).toEqual(["#", "Sun"]);
        await expect(canvas.getByRole("button", { name: "17 on 2026-03-17" })).toBeDisabled();
        await expect(canvas.getByRole("button", { name: "13 on 2026-03-13" })).toHaveAttribute(
          "data-weekend",
        );
        await expect(canvas.getByRole("button", { name: "15 on 2026-03-15" })).toHaveTextContent(
          "★",
        );
        await expect(canvas.queryByRole("button", { name: "1 on 2026-04-01" })).toBeNull();
      },
    },
    everyFirstDay: {
      render: (args) => (
        <For each={[0, 1, 2, 3, 4, 5, 6] as const}>
          {(day) => <Shown {...args} firstDayOfWeek={day} />}
        </For>
      ),
      play: async ({ canvas }) => {
        const first = canvas
          .getAllByRole("grid")
          .map((table: HTMLElement) => headerNames(within(table))[beforeTheDays.length]);
        await expect(first).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
      },
    },
    outsideDays: {
      args: { hideOutsideDates: false },
      play: async ({ canvas }) => {
        await expect(canvas.getByRole("button", { name: "1 April 2026" })).toBeVisible();
      },
    },
    noWeekdays: {
      args: { hideWeekdays: true },
      play: async ({ canvas }) => {
        await expect(canvas.queryAllByRole("columnheader")).toEqual([]);
      },
    },
    today: {
      args: { defaultDate: undefined },
      render: (args) => (
        <>
          <Shown {...args} highlightToday />
          <Shown {...args} highlightToday={false} />
        </>
      ),
      play: async ({ canvas }) => {
        const days = canvas.getAllByRole("button", { current: "date" });
        await expect(
          days.map((day: HTMLElement) => day.hasAttribute("data-highlight-today")),
        ).toEqual([true, false]);
      },
    },
  } satisfies Readonly<Record<string, StoryOf<CalendarArgs>>>;
}
