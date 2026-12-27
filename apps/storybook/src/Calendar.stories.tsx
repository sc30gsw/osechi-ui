import { Button } from "@osechi/core";
import { Calendar, type CalendarProps, createCalendar } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal, For } from "solid-js";
import { expect, fn, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { headerNames } from "#/header-names.ts";

const meta = {
  component: Calendar,
  argTypes: argTypesOf(Calendar),
  args: { defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof Calendar>;

export default meta;

type Played = { canvas: ReturnType<typeof within> };

async function expectPlainLevel({ canvas }: Played): Promise<void> {
  await expect(canvas.getByRole("button", { name: "Previous" })).toBeEnabled();
  await expect(canvas.getByRole("button", { name: "Next" })).toBeEnabled();
  await expect(canvas.getByRole("table").getBoundingClientRect().width).toBeLessThan(300);
  await expect(canvas.getAllByRole("cell")[0]).toHaveStyle({ padding: "0.5px" });
}

function focusedElement(): HTMLElement {
  const { activeElement } = document;
  if (!(activeElement instanceof HTMLElement)) throw new Error("Nothing has the focus.");
  return activeElement;
}

const noCellSpacing = {
  args: { withCellSpacing: false },
  play: async ({ canvas }: Played) => {
    await expect(canvas.getAllByRole("cell")[0]).toHaveStyle({ padding: "0px" });
  },
};

type Story = ComponentStory<typeof meta>;

const told = fn();

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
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
    static: false,
    hideOutsideDates: false,
    hideWeekdays: false,
    highlightToday: false,
    withWeekNumbers: false,
  },
  play: async ({ canvas, userEvent }) => {
    const button = (name: string) => canvas.getByRole("button", { name });
    await expectPlainLevel({ canvas });
    await expect(headerNames(canvas)).toEqual(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
    await userEvent.click(button("March 2026"));
    await expect(focusedElement()).toBe(button("2026"));
    await userEvent.click(button("2026"));
    await expect(canvas.getByText("2020 – 2029")).toBeVisible();
    await userEvent.click(button("2024"));
    await userEvent.click(button("Feb"));
    await expect(button("February 2024")).toBeVisible();
    await expect(focusedElement().closest("table")).toBe(canvas.getByRole("table"));
  },
};

export const TurnsThePage: Story = {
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
};

export const EveryTurn: Story = {
  args: {
    onNextYear: (date) => told(`next year ${date}`),
    onPreviousYear: (date) => told(`previous year ${date}`),
    onNextDecade: (date) => told(`next decade ${date}`),
    onPreviousDecade: (date) => told(`previous decade ${date}`),
  },
  render: (args) => (
    <For each={["year", "decade"] as const}>
      {(level) => <Calendar {...args} defaultLevel={level} />}
    </For>
  ),
  play: async ({ canvas, userEvent }) => {
    told.mockClear();
    for (const name of ["Next", "Previous"]) {
      for (const button of canvas.getAllByRole("button", { name })) await userEvent.click(button);
    }
    await expect(told.mock.calls.flat()).toEqual([
      "next year 2027-03-14",
      "next decade 2036-03-14",
      "previous year 2026-03-14",
      "previous decade 2026-03-14",
    ]);
  },
};

export const Picks: Story = {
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
};

export const UpToThreeDays: Story = {
  render: (args) => {
    const [chosen, setChosen] = createSignal<readonly string[]>([]);
    const toggle = (date: string) =>
      setChosen((days) => {
        if (days.includes(date)) return days.filter((day) => day !== date);
        return days.length < 3 ? [...days, date] : days;
      });
    return (
      <Calendar
        {...args}
        getDayProps={(date) => ({
          selected: chosen().includes(date),
          onClick: () => toggle(date),
        })}
      />
    );
  },
  play: async ({ canvas, userEvent }) => {
    const pressed = () =>
      canvas
        .queryAllByRole("button", { pressed: true })
        .map((day) => day.getAttribute("aria-label"));
    for (const day of [10, 11, 12, 13]) {
      await userEvent.click(canvas.getByRole("button", { name: `${day} March 2026` }));
    }
    await expect(pressed()).toEqual(["10 March 2026", "11 March 2026", "12 March 2026"]);
    await userEvent.click(canvas.getByRole("button", { name: "11 March 2026" }));
    await expect(pressed()).toEqual(["10 March 2026", "12 March 2026"]);
  },
};

export const HeldByTheApp: Story = {
  render: (args) => {
    const [level, setLevel] = createSignal<NonNullable<CalendarProps["level"]>>("year");
    const [date, setDate] = createSignal("2026-03-14");
    return (
      <>
        <Calendar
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
};

export const EveryLevel: Story = {
  render: (args) => (
    <For each={["month", "year", "decade"] as const}>
      {(level) => <Calendar {...args} level={level} />}
    </For>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "March 2026" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Mar" })).toBeVisible();
    await expect(canvas.getByText("2020 – 2029")).toBeVisible();
  },
};

export const LowestAndHighest: Story = {
  args: { minLevel: "year", maxLevel: "year" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
    await expect(canvas.getByRole("button", { name: "Jun" })).toBeVisible();
    await expect(canvas.getByText("2026")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "2026" })).toBeNull();
  },
};

export const LowestYear: Story = {
  args: { minLevel: "year" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
    await expect(canvas.getByRole("button", { name: "Jun" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "2026" })).toBeVisible();
  },
};

export const OneLevel: Story = {
  render: (args) => (
    <For each={["month", "year", "decade"] as const}>
      {(level) => <Calendar {...args} minLevel={level} defaultLevel={level} maxLevel={level} />}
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
};

export const Limits: Story = {
  args: { minDate: "2026-03-10", maxDate: "2026-03-25" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "9 March 2026" })).toBeDisabled();
  },
};

export const Columns: Story = {
  args: { numberOfColumns: 2, columnsToScroll: 1 },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByRole("table")).toHaveLength(2);
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "May 2026" })).toBeVisible();
  },
};

export const YearKeys: Story = {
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
};

export const NoYearKeys: Story = {
  args: { enableKeyboardNavigation: false },
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("button", { name: "14 March 2026" }).focus();
    await userEvent.keyboard("{Control>}{ArrowDown}{/Control}y");
    await expect(canvas.getByRole("button", { name: "March 2026" })).toBeVisible();
    await userEvent.keyboard("{ArrowRight}");
    await expect(focusedElement()).toHaveAccessibleName("15 March 2026");
  },
};

export const NativeSelects: Story = {
  args: { withNativeLevelSelect: true, yearsSelectRange: [2024, 2028] },
  play: async ({ canvas, userEvent }) => {
    const year = canvas.getByRole("combobox", { name: "Year" });
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Month" }), "June");
    await userEvent.selectOptions(year, "2028");
    await expect(canvas.getByRole("button", { name: "14 June 2028" })).toBeVisible();
    await expect(year.querySelectorAll("option")).toHaveLength(5);
  },
};

export const Named: Story = {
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
};

export const Japanese: Story = {
  args: { locale: "ja" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("3月 2026")).toBeVisible();
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "560px" }}>
      <Calendar {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table").getBoundingClientRect().width).toBe(560);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Next" })).toHaveStyle({ height: "48px" });
  },
};

export const NoCellSpacing: Story = { args: noCellSpacing.args, play: noCellSpacing.play };

export const CustomControls: Story = {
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
};

export const CustomDays: Story = {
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
    await expect(canvas.getByRole("button", { name: "15 on 2026-03-15" })).toHaveTextContent("★");
    await expect(canvas.queryByRole("button", { name: "1 on 2026-04-01" })).toBeNull();
  },
};

export const EveryFirstDay: Story = {
  render: (args) => (
    <For each={[0, 1, 2, 3, 4, 5, 6] as const}>
      {(day) => <Calendar {...args} firstDayOfWeek={day} />}
    </For>
  ),
  play: async ({ canvas }) => {
    const first = canvas
      .getAllByRole("table")
      .map((table) => table.querySelector("th")?.textContent);
    await expect(first).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
  },
};

export const OutsideDays: Story = {
  args: { hideOutsideDates: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "1 April 2026" })).toBeVisible();
  },
};

export const NoWeekdays: Story = {
  args: { hideWeekdays: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByRole("columnheader")).toEqual([]);
  },
};

export const ControlledFromOutside: Story = {
  args: { defaultDate: undefined },
  render: (args) => {
    const calendar = createCalendar({ defaultDate: "2026-03-14" });
    return (
      <>
        <Button onClick={calendar.previous}>Back</Button>
        <Button onClick={calendar.next}>Onward</Button>
        <Button onClick={() => calendar.setLevel("decade")}>Show the years</Button>
        <Calendar {...args} controller={calendar} />
        <output>
          {calendar.getDisplayedLevel()} {calendar.getDisplayedDate()}
        </output>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const press = (name: string) => userEvent.click(canvas.getByRole("button", { name }));
    await press("Onward");
    await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
    await press("Show the years");
    await expect(canvas.getByText("2020 – 2029")).toBeVisible();
    await press("Back");
    await expect(canvas.getByText("2010 – 2019")).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("decade 2016-04-14");
  },
};

export const Static: Story = {
  args: { static: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "14 March 2026" })).toBeNull();
    await expect(canvas.getByText("14")).not.toHaveAttribute("tabindex");
  },
};

export const Today: Story = {
  args: { defaultDate: undefined },
  render: (args) => (
    <>
      <Calendar {...args} highlightToday />
      <Calendar {...args} highlightToday={false} />
    </>
  ),
  play: async ({ canvas }) => {
    const days = canvas.getAllByRole("button", { current: "date" });
    await expect(days.map((day) => day.hasAttribute("data-highlight-today"))).toEqual([
      true,
      false,
    ]);
  },
};
