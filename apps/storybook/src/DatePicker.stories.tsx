import { Button } from "@osechi/core";
import {
  createCalendar,
  DatePicker,
  type DatePickerType,
  type DatePickerValue,
} from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { calendarStoriesOf } from "#/calendar-stories.tsx";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: DatePicker,
  argTypes: argTypesOf(DatePicker),
  args: { defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof DatePicker>;

export default meta;

type Story = ComponentStory<typeof meta>;
type Canvas = ReturnType<typeof within>;

const told = fn();
const stories = calendarStoriesOf(DatePicker);

const pressed = (canvas: Canvas) =>
  canvas
    .queryAllByRole("button", { pressed: true })
    .map((day: HTMLElement) => day.getAttribute("aria-label"));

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
    const day = (name: string) => userEvent.click(canvas.getByRole("button", { name }));
    await day("10 March 2026");
    await day("12 March 2026");
    await day("12 March 2026");
    await expect(pressed(canvas)).toEqual(["12 March 2026"]);
    await expect(told.mock.calls.flat()).toEqual(["2026-03-10", "2026-03-12", "2026-03-12"]);
  },
} satisfies Story;

export const Deselects = {
  args: { allowDeselect: true, defaultValue: "2026-03-12" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "12 March 2026" }));
    await expect(pressed(canvas)).toEqual([]);
  },
} satisfies Story;

export const SeveralDates = {
  args: { type: "multiple", defaultValue: ["2026-03-10"] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "12 March 2026" }));
    await expect(pressed(canvas)).toEqual(["10 March 2026", "12 March 2026"]);
    await userEvent.click(canvas.getByRole("button", { name: "10 March 2026" }));
    await expect(pressed(canvas)).toEqual(["12 March 2026"]);
  },
} satisfies Story;

export const RangeOverTwoMonths = {
  args: { type: "range", numberOfColumns: 2 },
  play: async ({ canvas, userEvent }) => {
    const day = (name: string) => canvas.getByRole("button", { name });
    await userEvent.click(day("30 March 2026"));
    await userEvent.hover(day("2 April 2026"));
    await expect(day("1 April 2026")).toHaveAttribute("data-in-range");
    await userEvent.click(day("2 April 2026"));
    await expect(pressed(canvas)).toEqual(["30 March 2026", "2 April 2026"]);
    await expect(day("31 March 2026")).toHaveAttribute("data-in-range");
  },
} satisfies Story;

export const RangeOfOneDay = {
  args: { type: "range", allowSingleDateInRange: true, defaultValue: ["2026-03-12", null] },
  play: async ({ canvas, userEvent }) => {
    const day = canvas.getByRole("button", { name: "12 March 2026" });
    await userEvent.click(day);
    await expect(day).toHaveAttribute("data-first-in-range");
    await expect(day).toHaveAttribute("data-last-in-range");
  },
} satisfies Story;

export const Presets = {
  args: {
    presets: [
      { value: "2026-03-13", label: "Yesterday" },
      { value: "2026-03-14", label: "Today" },
      { value: "2026-04-14", label: "Next month" },
      { value: null, label: "No date" },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    const preset = (name: string) => canvas.getByRole("button", { name });
    await userEvent.click(preset("Next month"));
    await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
    await expect(pressed(canvas)).toEqual(["14 April 2026"]);
    preset("Next month").focus();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(preset("No date")).toHaveFocus();
    await expect(pressed(canvas)).toEqual([]);
  },
} satisfies Story;

export const PresetsOfRanges = {
  args: {
    type: "range",
    presets: [
      { value: ["2026-03-12", "2026-03-14"], label: "Last two days" },
      { value: ["2026-03-01", "2026-03-31"], label: "This month" },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Last two days" }));
    await expect(pressed(canvas)).toEqual(["12 March 2026", "14 March 2026"]);
  },
} satisfies Story;

export const HeldByTheApp: Story = {
  render: (args) => {
    const [stay, setStay] = createSignal<DatePickerValue<DatePickerType>>([null, null]);
    return (
      <>
        <DatePicker {...args} type="range" value={stay()} onChange={(next) => setStay(next)} />
        <output>{String(stay())}</output>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "12 March 2026" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("2026-03-12,");
    await userEvent.click(canvas.getByRole("button", { name: "10 March 2026" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("2026-03-10,2026-03-12");
  },
};

export const Limits = {
  args: {
    minDate: "2026-03-10",
    maxDate: "2026-03-25",
    excludeDate: (date) => new Date(date).getUTCDay() === 0,
  },
  play: async ({ canvas }) => {
    for (const name of ["9 March 2026", "15 March 2026", "26 March 2026"]) {
      await expect(canvas.getByRole("button", { name })).toBeDisabled();
    }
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
        <DatePicker {...args} controller={calendar} defaultValue="2026-04-01" />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Onward" }));
    await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
    await expect(pressed(canvas)).toEqual(["1 April 2026"]);
  },
};

export const Large = {
  args: { size: "lg", presets: [{ value: "2026-03-14", label: "Today" }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Next" })).toHaveStyle({ height: "48px" });
    await expect(canvas.getByRole("button", { name: "Today" })).toHaveStyle({ fontSize: "16px" });
  },
} satisfies Story;

export const DefaultPages: Story = { ...stories.defaults, play: stories.defaults.play };

export const LowestYear: Story = { ...stories.lowestYear, play: stories.lowestYear.play };

export const RangeNotOfOne = {
  args: { type: "range", allowSingleDateInRange: false, defaultValue: ["2026-03-12", null] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "12 March 2026" }));
    await expect(pressed(canvas)).toEqual([]);
  },
} satisfies Story;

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

export const Columns: Story = { ...stories.columns, play: stories.columns.play };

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
