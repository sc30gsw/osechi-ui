import { Button } from "@osechi/core";
import {
  createCalendar,
  YearPicker,
  type DatePickerType,
  type DatePickerValue,
} from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { yearsStoriesOf } from "#/calendar-stories.tsx";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: YearPicker,
  argTypes: argTypesOf(YearPicker),
  args: { defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof YearPicker>;

export default meta;

type Story = ComponentStory<typeof meta>;
type Canvas = ReturnType<typeof within>;

const told = fn();
const stories = yearsStoriesOf(YearPicker);

const pressed = (canvas: Canvas) =>
  canvas
    .queryAllByRole("button", { pressed: true })
    .map(({ textContent }: HTMLElement) => textContent);

export const Configurator: Story = configuratorOf(meta);

export const Default = {
  args: { type: "default", allowDeselect: false, onChange: (value) => told(value) },
  play: async ({ canvas, userEvent }) => {
    told.mockClear();
    for (const name of ["2023", "2024", "2024"]) {
      await userEvent.click(canvas.getByRole("button", { name }));
    }
    await expect(pressed(canvas)).toEqual(["2024"]);
    await expect(told.mock.calls.flat()).toEqual(["2023-01-01", "2024-01-01", "2024-01-01"]);
  },
} satisfies Story;

export const Deselects = {
  args: { allowDeselect: true, defaultValue: "2023-01-01" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "2023" }));
    await expect(pressed(canvas)).toEqual([]);
  },
} satisfies Story;

export const SeveralYears = {
  args: { type: "multiple", defaultValue: ["2023-01-01"] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "2027" }));
    await expect(pressed(canvas)).toEqual(["2023", "2027"]);
    await userEvent.click(canvas.getByRole("button", { name: "2028" }));
    await expect(pressed(canvas)).toEqual(["2023", "2027", "2028"]);
  },
} satisfies Story;

export const Range = {
  args: { type: "range" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "2023" }));
    await userEvent.hover(canvas.getByRole("button", { name: "2027" }));
    await expect(canvas.getByRole("button", { name: "2024" })).toHaveAttribute("data-in-range");
    await userEvent.click(canvas.getByRole("button", { name: "2027" }));
    await expect(pressed(canvas)).toEqual(["2023", "2027"]);
  },
} satisfies Story;

export const RangeOfOne = {
  args: { type: "range", allowSingleDateInRange: true, defaultValue: ["2023-01-01", null] },
  play: async ({ canvas, userEvent }) => {
    const control = canvas.getByRole("button", { name: "2023" });
    await userEvent.click(control);
    await expect(control).toHaveAttribute("data-first-in-range");
    await expect(control).toHaveAttribute("data-last-in-range");
  },
} satisfies Story;

export const Presets = {
  args: {
    presets: [
      { value: "2024-01-01", label: "This one" },
      { value: "2034-01-01", label: "Later" },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Later" }));
    await expect(canvas.getByText("2030 – 2039")).toBeVisible();
    await expect(pressed(canvas)).toHaveLength(1);
  },
} satisfies Story;

export const HeldByTheApp: Story = {
  render: (args) => {
    const [chosen, setChosen] = createSignal<DatePickerValue<DatePickerType>>(null);
    return (
      <>
        <YearPicker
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
    await userEvent.click(canvas.getByRole("button", { name: "2027" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("2027-01-01");
    await expect(pressed(canvas)).toEqual(["2027"]);
  },
};

export const Limits = {
  args: { minDate: "2024-01-01", maxDate: "2027-01-01" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "2023" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "2024" })).toBeEnabled();
  },
} satisfies Story;

export const ColumnsOfYears = {
  args: { type: "range", numberOfColumns: 2 },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("grid")).toHaveLength(2);
  },
} satisfies Story;

export const Formatted = {
  args: { yearsListFormat: "[y]YY", decadeLabelFormat: "YY" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("20 – 29")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "y24" })).toBeVisible();
  },
} satisfies Story;

export const DefaultPages: Story = { ...stories.defaults, play: stories.defaults.play };

export const NoYearKeys: Story = { ...stories.noYearKeys, play: stories.noYearKeys.play };

export const Japanese: Story = { ...stories.japanese, play: stories.japanese.play };

export const RangeNotOfOne = {
  args: { type: "range", allowSingleDateInRange: false, defaultValue: ["2024-01-01", null] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "2024" }));
    await expect(pressed(canvas)).toEqual([]);
  },
} satisfies Story;

export const FullWidth: Story = { ...stories.fullWidth, play: stories.fullWidth.play };

export const NoCellSpacing: Story = { ...stories.noCellSpacing, play: stories.noCellSpacing.play };

export const NamedArrows: Story = { ...stories.namedArrows, play: stories.namedArrows.play };

export const Large: Story = { ...stories.large, play: stories.large.play };

export const TurnsThePage: Story = { ...stories.turnsThePage, play: stories.turnsThePage.play };

export const Picks: Story = { ...stories.picks, play: stories.picks.play };

export const HeldPage: Story = { ...stories.heldPage, play: stories.heldPage.play };

export const TwoDecades: Story = { ...stories.twoDecades, play: stories.twoDecades.play };

export const ControlledFromOutside: Story = {
  args: { defaultDate: undefined },
  render: (args) => {
    const calendar = createCalendar({ defaultDate: "2026-03-14" });
    return (
      <>
        <Button onClick={calendar.nextDecade}>Onward</Button>
        <YearPicker {...args} controller={calendar} />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Onward" }));
    await expect(canvas.getByText("2030 – 2039")).toBeVisible();
  },
};
