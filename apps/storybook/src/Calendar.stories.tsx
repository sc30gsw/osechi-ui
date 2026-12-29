import { Button } from "@osechi/core";
import { Calendar, createCalendar } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { calendarStoriesOf, focusedElement } from "#/calendar-stories.tsx";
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
  await expect(canvas.getByRole("grid").getBoundingClientRect().width).toBeLessThan(300);
  await expect(canvas.getAllByRole("cell")[0]).toHaveStyle({ padding: "0.5px" });
}

type Story = ComponentStory<typeof meta>;

const stories = calendarStoriesOf(Calendar);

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
    await expect(focusedElement().closest("table")).toBe(canvas.getByRole("grid"));
  },
};

export const TurnsThePage: Story = stories.turnsThePage;

export const EveryTurn: Story = stories.everyTurn;

export const Picks: Story = stories.picks;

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

export const HeldByTheApp: Story = stories.heldPage;

export const EveryLevel: Story = stories.everyLevel;

export const LowestAndHighest: Story = stories.lowestAndHighest;

export const LowestYear: Story = {
  args: { minLevel: "year" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
    await expect(canvas.getByRole("button", { name: "Jun" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "2026" })).toBeVisible();
  },
};

export const OneLevel: Story = stories.oneLevel;

export const Limits: Story = {
  args: { minDate: "2026-03-10", maxDate: "2026-03-25" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "9 March 2026" })).toBeDisabled();
  },
};

export const Columns: Story = stories.columns;

export const YearKeys: Story = stories.yearKeys;

export const NoYearKeys: Story = stories.noYearKeys;

export const NativeSelects: Story = stories.nativeSelects;

export const Named: Story = stories.named;

export const Japanese: Story = stories.japanese;

export const FullWidth: Story = stories.fullWidth;

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Next" })).toHaveStyle({ height: "48px" });
  },
};

export const NoCellSpacing: Story = stories.noCellSpacing;

export const CustomControls: Story = stories.customControls;

export const CustomDays: Story = stories.customDays;

export const EveryFirstDay: Story = stories.everyFirstDay;

export const OutsideDays: Story = stories.outsideDays;

export const NoWeekdays: Story = stories.noWeekdays;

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

export const Today: Story = stories.today;
