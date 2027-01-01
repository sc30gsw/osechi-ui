import { Button } from "@osechi/core";
import {
  createCalendar,
  QuarterPicker,
  type DatePickerType,
  type DatePickerValue,
} from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { expectPlainPage, yearPagesStoriesOf } from "#/calendar-stories.tsx";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: QuarterPicker,
  argTypes: argTypesOf(QuarterPicker),
  args: { defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof QuarterPicker>;

export default meta;

type Story = ComponentStory<typeof meta>;
type Canvas = ReturnType<typeof within>;

const told = fn();
const stories = yearPagesStoriesOf(QuarterPicker);

const pressed = (canvas: Canvas) =>
  canvas
    .queryAllByRole("button", { pressed: true })
    .map(({ textContent }: HTMLElement) => textContent);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { type: "default", allowDeselect: false, onChange: (value) => told(value) },
  play: async ({ canvas, userEvent }) => {
    told.mockClear();
    for (const name of ["Q1", "Q2", "Q2"]) {
      await userEvent.click(canvas.getByRole("button", { name }));
    }
    await expect(pressed(canvas)).toEqual(["Q2"]);
    await expect(told.mock.calls.flat()).toEqual(["2026-01-01", "2026-04-01", "2026-04-01"]);
  },
};

export const Deselects: Story = {
  args: { allowDeselect: true, defaultValue: "2026-01-01" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Q1" }));
    await expect(pressed(canvas)).toEqual([]);
  },
};

export const SeveralQuarters: Story = {
  args: { type: "multiple", defaultValue: ["2026-01-01"] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Q4" }));
    await expect(pressed(canvas)).toEqual(["Q1", "Q4"]);
    await userEvent.click(canvas.getByRole("button", { name: "Q2" }));
    await expect(pressed(canvas)).toEqual(["Q1", "Q2", "Q4"]);
  },
};

export const Range: Story = {
  args: { type: "range" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Q1" }));
    await userEvent.hover(canvas.getByRole("button", { name: "Q4" }));
    await expect(canvas.getByRole("button", { name: "Q2" })).toHaveAttribute("data-in-range");
    await userEvent.click(canvas.getByRole("button", { name: "Q4" }));
    await expect(pressed(canvas)).toEqual(["Q1", "Q4"]);
  },
};

export const RangeOfOne: Story = {
  args: { type: "range", allowSingleDateInRange: true, defaultValue: ["2026-01-01", null] },
  play: async ({ canvas, userEvent }) => {
    const control = canvas.getByRole("button", { name: "Q1" });
    await userEvent.click(control);
    await expect(control).toHaveAttribute("data-first-in-range");
    await expect(control).toHaveAttribute("data-last-in-range");
  },
};

export const Presets: Story = {
  args: {
    presets: [
      { value: "2026-04-01", label: "This one" },
      { value: "2027-05-01", label: "Later" },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Later" }));
    await expect(canvas.getByRole("button", { name: "2027" })).toBeVisible();
    await expect(pressed(canvas)).toHaveLength(1);
  },
};

export const HeldByTheApp: Story = {
  render: (args) => {
    const [chosen, setChosen] = createSignal<DatePickerValue<DatePickerType>>(null);
    return (
      <>
        <QuarterPicker
          {...args}
          type="default"
          value={chosen()}
          onChange={(next) => setChosen(next)}
        />
        <output>{String(chosen())}</output>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Q4" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("2026-10-01");
    await expect(pressed(canvas)).toEqual(["Q4"]);
  },
};

export const Limits: Story = {
  args: { minDate: "2026-04-01", maxDate: "2026-09-30" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Q1" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Q2" })).toBeEnabled();
  },
};

export const ColumnsOfYears: Story = {
  args: { type: "range", numberOfColumns: 2 },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("grid")).toHaveLength(2);
  },
};

export const FromTheYears: Story = {
  args: {
    defaultLevel: "decade",
    defaultValue: "2024-05-01",
    onLevelChange: (level) => told(level),
  },
  play: async ({ canvas, userEvent }) => {
    told.mockClear();
    await expect(pressed(canvas)).toEqual(["2024"]);
    await userEvent.click(canvas.getByRole("button", { name: "2024" }));
    await expect(pressed(canvas)).toEqual(["Q2"]);
    await expect(told.mock.calls.flat()).toEqual(["year"]);
  },
};

export const Written: Story = {
  args: {
    quartersListFormat: "[Quarter] Q",
    getQuarterControlProps: (date) => ({ disabled: date === "2026-10-01" }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Quarter 1" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "Quarter 4" })).toBeDisabled();
  },
};

export const RangeNotOfOne: Story = {
  args: { type: "range", allowSingleDateInRange: false, defaultValue: ["2026-01-01", null] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Q1" }));
    await expect(pressed(canvas)).toEqual([]);
  },
};

export const DefaultPages: Story = {
  args: {
    defaultLevel: "year",
    maxLevel: "decade",
    fullWidth: false,
    withCellSpacing: true,
    withNativeLevelSelect: false,
  },
  play: async ({ canvas, userEvent }) => {
    await expectPlainPage(canvas);
    await expect(canvas.getByRole("button", { name: "Q1" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "2026" }));
    await expect(canvas.getByText("2020 – 2029")).toBeVisible();
  },
};

export const Picks: Story = {
  args: {
    defaultLevel: "decade",
    onYearSelect: (date) => told(`year ${date}`),
    onQuarterSelect: (date) => told(`quarter ${date}`),
    onYearMouseEnter: (event, date) => told(`${event.type} ${date}`),
    onQuarterMouseEnter: (event, date) => told(`${event.type} ${date}`),
  },
  play: async ({ canvas, userEvent }) => {
    told.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "2024" }));
    await userEvent.click(canvas.getByRole("button", { name: "Q3" }));
    const calls = told.mock.calls.flat();
    await expect(calls.filter((call) => !call.startsWith("mouseenter"))).toEqual([
      "year 2024-01-01",
      "quarter 2024-07-01",
    ]);
    await expect(calls).toContain("mouseenter 2024-01-01");
    await expect(calls).toContain("mouseenter 2024-07-01");
  },
};

export const CustomYears: Story = {
  args: {
    getYearControlProps: (date) => ({ disabled: date === "2025-01-01" }),
    yearLabelFormat: "[Year] YYYY",
    decadeLabelFormat: "YY",
    yearsListFormat: "[y]YY",
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Year 2026" }));
    await expect(canvas.getByText("20 – 29")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "y25" })).toBeDisabled();
  },
};

export const Japanese: Story = {
  args: { locale: "ja", quartersListFormat: "MMM" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "4月" })).toBeVisible();
  },
};

export const ControlledFromOutside: Story = {
  args: { defaultDate: undefined },
  render: (args) => {
    const calendar = createCalendar({ defaultDate: "2031-03-14" });
    return (
      <>
        <Button onClick={calendar.nextYear}>Onward</Button>
        <QuarterPicker {...args} controller={calendar} />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Onward" }));
    await expect(canvas.getByRole("button", { name: "2032" })).toBeVisible();
  },
};

export const FullWidth: Story = { ...stories.fullWidth, play: stories.fullWidth.play };

export const NoCellSpacing: Story = { ...stories.noCellSpacing, play: stories.noCellSpacing.play };

export const NamedArrows: Story = { ...stories.namedArrows, play: stories.namedArrows.play };

export const Large: Story = { ...stories.large, play: stories.large.play };

export const EveryTurn: Story = { ...stories.everyTurn, play: stories.everyTurn.play };

export const HeldPage: Story = { ...stories.heldPage, play: stories.heldPage.play };

export const EveryLevel: Story = { ...stories.everyLevel, play: stories.everyLevel.play };

export const Highest: Story = { ...stories.highest, play: stories.highest.play };

export const TwoYears: Story = { ...stories.twoYears, play: stories.twoYears.play };

export const NativeSelects: Story = { ...stories.nativeSelects, play: stories.nativeSelects.play };
