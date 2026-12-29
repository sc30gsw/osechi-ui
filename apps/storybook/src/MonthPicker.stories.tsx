import { Button } from "@osechi/core";
import {
  createCalendar,
  MonthPicker,
  type DatePickerType,
  type DatePickerValue,
} from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { monthsStoriesOf } from "#/calendar-stories.tsx";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: MonthPicker,
  argTypes: argTypesOf(MonthPicker),
  args: { defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof MonthPicker>;

export default meta;

type Story = ComponentStory<typeof meta>;
type Canvas = ReturnType<typeof within>;

const told = fn();
const stories = monthsStoriesOf(MonthPicker);

const pressed = (canvas: Canvas) =>
  canvas
    .queryAllByRole("button", { pressed: true })
    .map(({ textContent }: HTMLElement) => textContent);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { type: "default", allowDeselect: false, onChange: (value) => told(value) },
  play: async ({ canvas, userEvent }) => {
    told.mockClear();
    for (const name of ["Feb", "Mar", "Mar"]) {
      await userEvent.click(canvas.getByRole("button", { name }));
    }
    await expect(pressed(canvas)).toEqual(["Mar"]);
    await expect(told.mock.calls.flat()).toEqual(["2026-02-01", "2026-03-01", "2026-03-01"]);
  },
};

export const Deselects: Story = {
  args: { allowDeselect: true, defaultValue: "2026-02-01" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Feb" }));
    await expect(pressed(canvas)).toEqual([]);
  },
};

export const SeveralMonths: Story = {
  args: { type: "multiple", defaultValue: ["2026-02-01"] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
    await expect(pressed(canvas)).toEqual(["Feb", "Jun"]);
  },
};

export const Range: Story = {
  args: { type: "range" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Feb" }));
    await userEvent.hover(canvas.getByRole("button", { name: "Jun" }));
    await expect(canvas.getByRole("button", { name: "Mar" })).toHaveAttribute("data-in-range");
    await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
    await expect(pressed(canvas)).toEqual(["Feb", "Jun"]);
  },
};

export const RangeOfOne: Story = {
  args: { type: "range", allowSingleDateInRange: true, defaultValue: ["2026-02-01", null] },
  play: async ({ canvas, userEvent }) => {
    const control = canvas.getByRole("button", { name: "Feb" });
    await userEvent.click(control);
    await expect(control).toHaveAttribute("data-first-in-range");
    await expect(control).toHaveAttribute("data-last-in-range");
  },
};

export const Presets: Story = {
  args: {
    presets: [
      { value: "2026-03-01", label: "This one" },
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
        <MonthPicker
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
    await userEvent.click(canvas.getByRole("button", { name: "Jun" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("2026-06-01");
    await expect(pressed(canvas)).toEqual(["Jun"]);
  },
};

export const Limits: Story = {
  args: { minDate: "2026-03-01", maxDate: "2026-06-01" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Feb" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Mar" })).toBeEnabled();
  },
};

export const ColumnsOfMonths: Story = {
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
    await expect(pressed(canvas)).toEqual(["May"]);
    await expect(told.mock.calls.flat()).toEqual(["year"]);
  },
};

export const FullWidth: Story = stories.fullWidth;

export const NoCellSpacing: Story = stories.noCellSpacing;

export const NamedArrows: Story = stories.namedArrows;

export const Large: Story = stories.large;

export const EveryTurn: Story = stories.everyTurn;

export const Picks: Story = stories.picks;

export const HeldPage: Story = stories.heldPage;

export const EveryLevel: Story = stories.everyLevel;

export const Highest: Story = stories.highest;

export const TwoYears: Story = stories.twoYears;

export const NativeSelects: Story = stories.nativeSelects;

export const CustomControls: Story = stories.customControls;

export const Japanese: Story = stories.japanese;

export const ControlledFromOutside: Story = {
  args: { defaultDate: undefined },
  render: (args) => {
    const calendar = createCalendar({ defaultDate: "2026-03-14" });
    return (
      <>
        <Button onClick={calendar.nextYear}>Onward</Button>
        <MonthPicker {...args} controller={calendar} />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Onward" }));
    await expect(canvas.getByRole("button", { name: "2027" })).toBeVisible();
  },
};
