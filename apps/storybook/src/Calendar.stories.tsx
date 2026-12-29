import { Button } from "@osechi/core";
import { Calendar, createCalendar } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { calendarStoriesOf } from "#/calendar-stories.tsx";

const meta = {
  component: Calendar,
  argTypes: argTypesOf(Calendar),
  args: { defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof Calendar>;

export default meta;

type Story = ComponentStory<typeof meta>;

const stories = calendarStoriesOf(Calendar);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  ...stories.defaults,
  args: { ...stories.defaults.args, static: false },
  play: stories.defaults.play,
};

export const TurnsThePage: Story = { ...stories.turnsThePage, play: stories.turnsThePage.play };

export const EveryTurn: Story = { ...stories.everyTurn, play: stories.everyTurn.play };

export const Picks: Story = { ...stories.picks, play: stories.picks.play };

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

export const HeldByTheApp: Story = { ...stories.heldPage, play: stories.heldPage.play };

export const EveryLevel: Story = { ...stories.everyLevel, play: stories.everyLevel.play };

export const LowestAndHighest: Story = {
  ...stories.lowestAndHighest,
  play: stories.lowestAndHighest.play,
};

export const LowestYear: Story = { ...stories.lowestYear, play: stories.lowestYear.play };

export const OneLevel: Story = { ...stories.oneLevel, play: stories.oneLevel.play };

export const Limits: Story = {
  args: { minDate: "2026-03-10", maxDate: "2026-03-25" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "9 March 2026" })).toBeDisabled();
  },
};

export const Columns: Story = { ...stories.columns, play: stories.columns.play };

export const YearKeys: Story = { ...stories.yearKeys, play: stories.yearKeys.play };

export const NoYearKeys: Story = { ...stories.noYearKeys, play: stories.noYearKeys.play };

export const NativeSelects: Story = { ...stories.nativeSelects, play: stories.nativeSelects.play };

export const Named: Story = { ...stories.named, play: stories.named.play };

export const Japanese: Story = { ...stories.japanese, play: stories.japanese.play };

export const FullWidth: Story = { ...stories.fullWidth, play: stories.fullWidth.play };

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Next" })).toHaveStyle({ height: "48px" });
  },
};

export const NoCellSpacing: Story = { ...stories.noCellSpacing, play: stories.noCellSpacing.play };

export const CustomControls: Story = {
  ...stories.customControls,
  play: stories.customControls.play,
};

export const CustomDays: Story = { ...stories.customDays, play: stories.customDays.play };

export const EveryFirstDay: Story = { ...stories.everyFirstDay, play: stories.everyFirstDay.play };

export const OutsideDays: Story = { ...stories.outsideDays, play: stories.outsideDays.play };

export const NoWeekdays: Story = { ...stories.noWeekdays, play: stories.noWeekdays.play };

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

export const Today: Story = { ...stories.today, play: stories.today.play };
