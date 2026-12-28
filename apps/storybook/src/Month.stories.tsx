import { DatesProvider, Month } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import { For } from "solid-js";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { headerNames } from "#/header-names.ts";

const meta = {
  component: Month,
  argTypes: argTypesOf(Month),
  args: { month: "2026-01-15" },
} satisfies ComponentMeta<typeof Month>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

function tabStops(days: readonly HTMLElement[]): (string | null)[] {
  return days.filter(({ tabIndex }) => tabIndex === 0).map((day) => day.getAttribute("aria-label"));
}

const clicked = fn();

export const Default: Story = {
  args: {
    static: false,
    hideOutsideDates: false,
    hideWeekdays: false,
    withCellSpacing: true,
    highlightToday: false,
    withWeekNumbers: false,
    fullWidth: false,
  },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas)).toEqual(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
    const days = canvas.getAllByRole("button");
    await expect(days).toHaveLength(42);
    await expect(tabStops(days)).toHaveLength(1);
    await expect(canvas.getByRole("grid").getBoundingClientRect().width).toBeLessThan(300);
  },
};

export const Selected: Story = {
  args: {
    getDayProps: (date) => ({
      selected: date === "2026-01-15",
      onClick: () => clicked(date),
    }),
  },
  play: async ({ canvas, userEvent }) => {
    clicked.mockClear();
    await expect(canvas.getByRole("button", { pressed: true })).toHaveAccessibleName(
      "15 January 2026",
    );
    await expect(tabStops(canvas.getAllByRole("button"))).toEqual(["15 January 2026"]);
    await userEvent.click(canvas.getByRole("button", { name: "20 January 2026" }));
    await expect(clicked).toHaveBeenCalledExactlyOnceWith("2026-01-20");
  },
};

export const Range: Story = {
  args: {
    withCellSpacing: false,
    getDayProps: (date) => ({
      inRange: date >= "2026-01-13" && date <= "2026-01-22",
      firstInRange: date === "2026-01-13",
      lastInRange: date === "2026-01-22",
      selected: date === "2026-01-13" || date === "2026-01-22",
    }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button", { pressed: true })).toHaveLength(2);
  },
};

export const Japanese: Story = {
  args: { locale: "ja", firstDayOfWeek: 0 },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas)).toEqual(["日", "月", "火", "水", "木", "金", "土"]);
    await expect(canvas.getByRole("button", { name: "15 1月 2026" })).toBeVisible();
  },
};

const saturday = 6;

export const JapaneseWeekendColors: Story = {
  args: {
    locale: "ja",
    firstDayOfWeek: 0,
    getDayProps: (date) => {
      const selected = date === "2026-01-17";
      const isSaturday = new Date(`${date}T00:00:00`).getDay() === saturday;
      const isBlue = isSaturday && !selected && date.startsWith("2026-01");
      return { selected, style: isBlue ? { color: "var(--osechi-color-blue-9)" } : undefined };
    },
  },
  play: async ({ canvas }) => {
    const colorOf = (name: string) => getComputedStyle(canvas.getByRole("button", { name })).color;
    const [weekday, sunday, blue] = ["9 1月 2026", "11 1月 2026", "10 1月 2026"].map(colorOf);
    await expect(new Set([weekday, sunday, blue]).size).toBe(3);
    await expect(colorOf("24 1月 2026")).toBe(blue);
    await expect(colorOf("17 1月 2026")).not.toBe(blue);
    await expect(canvas.getByRole("button", { pressed: true })).toHaveAccessibleName("17 1月 2026");
    await expect(colorOf("7 2月 2026")).not.toBe(blue);
  },
};

export const WeekNumbers: Story = {
  args: { withWeekNumbers: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("row").map((row) => row.firstElementChild?.textContent),
    ).toEqual(["#", "1", "2", "3", "4", "5", "6"]);
  },
};

export const Limits: Story = {
  args: {
    minDate: "2026-01-08",
    maxDate: "2026-01-23",
    excludeDate: (date) => Temporal.PlainDate.from(date).dayOfWeek === 7,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "7 January 2026" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "18 January 2026" })).toBeDisabled();
    await expect(tabStops(canvas.getAllByRole("button"))).toEqual(["8 January 2026"]);
  },
};

export const OutsideDatesHidden: Story = {
  args: { hideOutsideDates: true },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")).toHaveLength(31);
  },
};

export const NoWeekdays: Story = {
  args: { hideWeekdays: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByRole("columnheader")).toEqual([]);
  },
};

export const Static: Story = {
  args: { static: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByRole("button")).toEqual([]);
    await expect(canvas.getByText("15")).not.toHaveAttribute("tabindex");
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "560px" }}>
      <Month {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("grid").getBoundingClientRect().width).toBe(560);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")[0]).toHaveStyle({ width: "48px", height: "48px" });
  },
};

export const CustomDay: Story = {
  args: {
    renderDay: (date) => (date.endsWith("-15") ? <strong>★</strong> : undefined),
    getDayAriaLabel: (date) =>
      date.endsWith("-15") ? `★ on ${date}` : `on ${date}, day ${Number(date.slice(-2))}`,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "★ on 2026-01-15" })).toHaveTextContent("★");
    await expect(canvas.getByRole("button", { name: "on 2026-01-16, day 16" })).toHaveTextContent(
      "16",
    );
  },
};

export const LongWeekdays: Story = {
  args: { weekdayFormat: "ddd" },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas).at(0)).toBe("Mon");
  },
};

export const FridayWeekend: Story = {
  args: { weekendDays: [5] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "16 January 2026" })).toHaveAttribute(
      "data-weekend",
    );
    await expect(canvas.getByRole("button", { name: "17 January 2026" })).not.toHaveAttribute(
      "data-weekend",
    );
  },
};

export const EveryFirstDayOfWeek: Story = {
  render: (args) => (
    <For each={[0, 1, 2, 3, 4, 5, 6] as const}>
      {(day) => <Month {...args} firstDayOfWeek={day} />}
    </For>
  ),
  play: async ({ canvas }) => {
    const names = headerNames(canvas).filter((_, index) => index % 7 === 0);
    await expect(names).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
  },
};

export const Today: Story = {
  render: (args) => {
    const today = Temporal.Now.plainDateISO().toString();
    return (
      <>
        <Month {...args} month={today} highlightToday />
        <Month {...args} month={today} highlightToday={false} />
      </>
    );
  },
  play: async ({ canvas }) => {
    const days = canvas.getAllByRole("button", { current: "date" });
    await expect(days.map((day) => day.hasAttribute("data-highlight-today"))).toEqual([
      true,
      false,
    ]);
  },
};

export const CellSpacing: Story = {
  render: (args) => (
    <>
      <Month {...args} withCellSpacing />
      <Month {...args} withCellSpacing={false} />
    </>
  ),
  play: async ({ canvas }) => {
    const [spaced, joined] = canvas.getAllByRole("grid");
    await expect(spaced?.querySelector("td")).toHaveStyle({ paddingTop: "0.5px" });
    await expect(joined?.querySelector("td")).toHaveStyle({ paddingTop: "0px" });
  },
};

export const OnlyItsOwnWeeks: Story = {
  render: (args) => (
    <>
      <Month {...args} />
      <DatesProvider settings={{ consistentWeeks: false }}>
        <Month {...args} />
      </DatesProvider>
    </>
  ),
  play: async ({ canvas }) => {
    const [six, own] = canvas.getAllByRole("grid");
    await expect(six?.querySelectorAll("tbody tr")).toHaveLength(6);
    await expect(own?.querySelectorAll("tbody tr")).toHaveLength(5);
  },
};
