import { WeekdaysRow, type WeekdaysRowProps } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { headerNames } from "#/header-names.ts";

const meta = {
  component: WeekdaysRow,
  argTypes: argTypesOf(WeekdaysRow),
  render: (args: WeekdaysRowProps) => (
    <table>
      <thead>
        <WeekdaysRow {...args} />
      </thead>
    </table>
  ),
} satisfies ComponentMeta<typeof WeekdaysRow>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { size: "sm", cellComponent: "th", withWeekNumbers: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("row")).toHaveAttribute("data-size", "sm");
    await expect(headerNames(canvas)).toEqual(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
  },
};

export const Japanese: Story = {
  args: { locale: "ja", firstDayOfWeek: 0 },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas)).toEqual(["日", "月", "火", "水", "木", "金", "土"]);
  },
};

export const LongNames: Story = {
  args: { weekdayFormat: "dddd" },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas).at(0)).toBe("Monday");
  },
};

export const CustomNames: Story = {
  args: {
    weekdayFormat: (date) =>
      Temporal.PlainDate.from(date).toLocaleString("en", { weekday: "narrow" }),
  },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas)).toEqual(["M", "T", "W", "T", "F", "S", "S"]);
  },
};

export const WeekNumbers: Story = {
  args: { withWeekNumbers: true },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas).slice(0, 2)).toEqual(["#", "Mo"]);
  },
};

export const DataCells: Story = {
  args: { cellComponent: "td" },
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByRole("columnheader")).toEqual([]);
    await expect(canvas.getAllByRole("cell")).toHaveLength(7);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("columnheader")[0]).toHaveStyle({
      fontSize: "16px",
      paddingBottom: "12px",
    });
  },
};

const everyFirstDayOfWeek = everyValueOf(meta, "firstDayOfWeek", {
  observe: {
    name: "the names of its cells",
    of: (container) => [[...container.querySelectorAll("th")].map((cell) => cell.textContent)],
  },
});
export const EveryFirstDayOfWeek: Story = {
  ...everyFirstDayOfWeek,
  play: everyFirstDayOfWeek.play,
};
