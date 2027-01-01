import { Button } from "@osechi/core";
import {
  createCalendar,
  type DatePickerType,
  type DatePickerValue,
  WeekPicker,
} from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { calendarStoriesOf } from "#/calendar-stories.tsx";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: WeekPicker,
  argTypes: argTypesOf(WeekPicker),
  args: { defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof WeekPicker>;

export default meta;

type Story = ComponentStory<typeof meta>;
type Canvas = ReturnType<typeof within>;

const told = fn();
const stories = calendarStoriesOf(WeekPicker, ["#"]);

const week = (canvas: Canvas, number: number) =>
  canvas.getByRole("button", { name: new RegExp(`^${number}, `) });

const picked = (canvas: Canvas) =>
  canvas
    .queryAllByRole("button", { pressed: true, name: /^\d+, / })
    .map((button: HTMLElement) => button.textContent);

export const Configurator: Story = configuratorOf(meta);

export const Default = {
  args: {
    type: "default",
    size: "sm",
    allowDeselect: false,
    onChange: (value) => told(value),
  },
  play: async ({ canvas, userEvent }) => {
    told.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "12 March 2026" }));
    await expect(picked(canvas)).toEqual(["11"]);
    await userEvent.click(week(canvas, 12));
    await expect(picked(canvas)).toEqual(["12"]);
    await expect(told.mock.calls.flat()).toEqual(["2026-03-09", "2026-03-16"]);
    await userEvent.click(week(canvas, 12));
    await expect(picked(canvas)).toEqual(["12"]);
  },
} satisfies Story;

export const Deselects = {
  args: { allowDeselect: true, defaultValue: "2026-03-12" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(week(canvas, 11));
    await expect(picked(canvas)).toEqual([]);
  },
} satisfies Story;

export const SeveralWeeks = {
  args: { type: "multiple", defaultValue: ["2026-03-10"] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(week(canvas, 13));
    await userEvent.click(week(canvas, 12));
    await expect(picked(canvas)).toEqual(["11", "12", "13"]);
  },
} satisfies Story;

export const RangeOfWeeks = {
  args: { type: "range", numberOfColumns: 2 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "4 March 2026" }));
    await userEvent.hover(canvas.getByRole("button", { name: "18 March 2026" }));
    await expect(canvas.getByRole("button", { name: "12 March 2026" })).toHaveAttribute(
      "data-in-range",
    );
    await userEvent.click(canvas.getByRole("button", { name: "18 March 2026" }));
    await expect(picked(canvas)).toEqual(["10", "12"]);
  },
} satisfies Story;

export const RangeOfOneWeek = {
  args: { type: "range", allowSingleDateInRange: true, defaultValue: ["2026-03-12", null] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(week(canvas, 11));
    await expect(canvas.getByRole("button", { name: "12 March 2026" })).toHaveAttribute(
      "data-last-in-range",
    );
  },
} satisfies Story;

export const FromSunday = {
  args: { firstDayOfWeek: 0, defaultValue: "2026-03-15" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "12, 15 March 2026 – 21 March 2026", pressed: true }),
    ).toBeVisible();
  },
} satisfies Story;

export const Presets = {
  args: {
    presets: [
      { value: "2026-03-14", label: "This week" },
      { value: "2026-04-14", label: "Next month" },
      { value: null, label: "No week" },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Next month" }));
    await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
    await expect(picked(canvas)).toEqual(["16"]);
  },
} satisfies Story;

export const HeldByTheApp: Story = {
  render: (args) => {
    const [stay, setStay] = createSignal<DatePickerValue<DatePickerType>>([null, null]);
    return (
      <>
        <WeekPicker {...args} type="range" value={stay()} onChange={(next) => setStay(next)} />
        <output>{String(stay())}</output>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(week(canvas, 12));
    await userEvent.click(week(canvas, 10));
    await expect(canvas.getByRole("status")).toHaveTextContent("2026-03-02,2026-03-16");
  },
};

export const WeeksThatAreOff = {
  args: {
    minDate: "2026-03-04",
    maxDate: "2026-03-29",
    getWeekControlProps: (first) => ({ disabled: first === "2026-03-16" }),
  },
  play: async ({ canvas, userEvent }) => {
    await expect(week(canvas, 12)).toBeDisabled();
    await expect(week(canvas, 14)).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "18 March 2026" })).toBeDisabled();
    week(canvas, 11).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(week(canvas, 13)).toHaveFocus();
  },
} satisfies Story;

export const Large = {
  args: { size: "lg", defaultValue: "2026-03-14" },
  play: async ({ canvas }) => {
    await expect(week(canvas, 11)).toHaveStyle({ height: "48px" });
  },
} satisfies Story;

export const RangeNotOfOne = {
  args: { type: "range", allowSingleDateInRange: false, defaultValue: ["2026-03-12", null] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(week(canvas, 11));
    await expect(picked(canvas)).toEqual([]);
  },
} satisfies Story;

export const ControlledFromOutside: Story = {
  args: { defaultDate: undefined },
  render: (args) => {
    const calendar = createCalendar({ defaultDate: "2026-03-14" });
    return (
      <>
        <Button onClick={calendar.previous}>Back</Button>
        <Button onClick={calendar.next}>Onward</Button>
        <WeekPicker {...args} controller={calendar} defaultValue="2026-04-01" />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Onward" }));
    await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
    await expect(picked(canvas)).toEqual(["14"]);
  },
};

export const DefaultPages: Story = { ...stories.defaults, play: stories.defaults.play };

export const LowestYear: Story = { ...stories.lowestYear, play: stories.lowestYear.play };

export const TurnsThePage: Story = { ...stories.turnsThePage, play: stories.turnsThePage.play };

export const EveryTurn: Story = { ...stories.everyTurn, play: stories.everyTurn.play };

export const Picks: Story = { ...stories.picks, play: stories.picks.play };

export const HeldPage: Story = { ...stories.heldPage, play: stories.heldPage.play };

export const EveryLevel: Story = { ...stories.everyLevel, play: stories.everyLevel.play };

export const LowestAndHighest: Story = {
  ...stories.lowestAndHighest,
  play: stories.lowestAndHighest.play,
};

export const OneLevel: Story = { ...stories.oneLevel, play: stories.oneLevel.play };

export const YearKeys: Story = { ...stories.yearKeys, play: stories.yearKeys.play };

export const NoYearKeys: Story = { ...stories.noYearKeys, play: stories.noYearKeys.play };

export const NativeSelects: Story = { ...stories.nativeSelects, play: stories.nativeSelects.play };

export const Named: Story = { ...stories.named, play: stories.named.play };

export const Japanese: Story = { ...stories.japanese, play: stories.japanese.play };

export const FullWidth: Story = { ...stories.fullWidth, play: stories.fullWidth.play };

export const NoCellSpacing: Story = { ...stories.noCellSpacing, play: stories.noCellSpacing.play };

export const CustomControls: Story = {
  ...stories.customControls,
  play: stories.customControls.play,
};

export const CustomDays: Story = { ...stories.customDays, play: stories.customDays.play };

export const EveryFirstDay: Story = { ...stories.everyFirstDay, play: stories.everyFirstDay.play };

export const OutsideDays: Story = { ...stories.outsideDays, play: stories.outsideDays.play };

export const NoWeekdays: Story = { ...stories.noWeekdays, play: stories.noWeekdays.play };

export const Today: Story = { ...stories.today, play: stories.today.play };
