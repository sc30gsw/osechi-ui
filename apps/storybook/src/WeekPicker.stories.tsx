import { type DatePickerType, type DatePickerValue, WeekPicker } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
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

const week = (canvas: Canvas, number: number) =>
  canvas.getByRole("button", { name: new RegExp(`^${number}, `) });

const picked = (canvas: Canvas) =>
  canvas
    .queryAllByRole("button", { pressed: true, name: /^\d+, / })
    .map((button: HTMLElement) => button.textContent);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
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
  },
};

export const Deselects: Story = {
  args: { allowDeselect: true, defaultValue: "2026-03-12" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(week(canvas, 11));
    await expect(picked(canvas)).toEqual([]);
  },
};

export const SeveralWeeks: Story = {
  args: { type: "multiple", defaultValue: ["2026-03-10"] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(week(canvas, 13));
    await expect(picked(canvas)).toEqual(["11", "13"]);
  },
};

export const RangeOfWeeks: Story = {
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
};

export const RangeOfOneWeek: Story = {
  args: { type: "range", allowSingleDateInRange: true, defaultValue: ["2026-03-12", null] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(week(canvas, 11));
    await expect(canvas.getByRole("button", { name: "12 March 2026" })).toHaveAttribute(
      "data-last-in-range",
    );
  },
};

export const FromSunday: Story = {
  args: { firstDayOfWeek: 0, defaultValue: "2026-03-15" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "12, 15 March 2026 – 21 March 2026", pressed: true }),
    ).toBeVisible();
  },
};

export const Presets: Story = {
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
};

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

export const WeeksThatAreOff: Story = {
  args: {
    minDate: "2026-03-04",
    getWeekControlProps: (first) => ({ disabled: first === "2026-03-16" }),
  },
  play: async ({ canvas, userEvent }) => {
    await expect(week(canvas, 12)).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "18 March 2026" })).toBeDisabled();
    week(canvas, 11).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(week(canvas, 13)).toHaveFocus();
  },
};

export const Large: Story = {
  args: { size: "lg", defaultValue: "2026-03-14" },
  play: async ({ canvas }) => {
    await expect(week(canvas, 11)).toHaveStyle({ height: "48px" });
  },
};
