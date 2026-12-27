import { MonthLevelGroup } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal, For } from "solid-js";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { turnsDisabled } from "#/calendar-header-plays.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  expectPlainLevel,
  focusedElement,
  namedHeader,
  noCellSpacing,
} from "#/date-level-plays.ts";
import { headerNames } from "#/header-names.ts";

const meta = {
  component: MonthLevelGroup,
  argTypes: argTypesOf(MonthLevelGroup),
  args: { month: "2026-03-14" },
} satisfies ComponentMeta<typeof MonthLevelGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: {
    previousDisabled: false,
    nextDisabled: false,
    numberOfColumns: 1,
    withCellSpacing: true,
    fullWidth: false,
    size: "sm",
    hasNextLevel: true,
    static: false,
    hideOutsideDates: false,
    hideWeekdays: false,
    highlightToday: false,
    withWeekNumbers: false,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "March 2026" })).toBeVisible();
    await expect(canvas.getAllByRole("button")).toHaveLength(45);
    await expectPlainLevel({ canvas });
    await expect(headerNames(canvas)).toEqual(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
  },
};

export const TurnsDisabled: Story = { args: turnsDisabled.args, play: turnsDisabled.play };

const named = namedHeader("March 2026");

export const NamedHeader: Story = { args: named.args, play: named.play };

export const NoCellSpacing: Story = { args: noCellSpacing.args, play: noCellSpacing.play };

const pressed = fn();

export const Presses: Story = {
  args: {
    onPrevious: () => pressed("previous"),
    onNext: () => pressed("next"),
    onLevelClick: () => pressed("level"),
    getDayProps: (date) => ({ selected: date === "2026-03-14", onClick: () => pressed(date) }),
  },
  play: async ({ canvas, userEvent }) => {
    pressed.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await userEvent.click(canvas.getByRole("button", { name: "March 2026" }));
    await userEvent.click(canvas.getByRole("button", { name: "14 March 2026", pressed: true }));
    await expect(pressed.mock.calls.flat()).toEqual(["previous", "next", "level", "2026-03-14"]);
  },
};

export const Limits: Story = {
  args: { minDate: "2026-03-10", maxDate: "2026-03-25" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
  },
};

export const Japanese: Story = {
  args: { locale: "ja" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("3月 2026")).toBeVisible();
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "560px" }}>
      <MonthLevelGroup {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table").getBoundingClientRect().width).toBe(560);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Next" })).toHaveStyle({ height: "48px" });
  },
};

export const NoLevelAbove: Story = {
  args: { hasNextLevel: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "March 2026" })).toBeNull();
    await expect(canvas.getByText("March 2026")).toBeVisible();
  },
};

export const WeekNumbers: Story = {
  args: { withWeekNumbers: true, firstDayOfWeek: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("columnheader", { name: "#" })).toBeVisible();
  },
};

export const CustomLabel: Story = {
  args: { monthLabelFormat: (month) => <em>{month.slice(0, 7)}</em> },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "2026-03" })).toBeVisible();
  },
};

export const OutsideDatesHidden: Story = {
  args: { hideOutsideDates: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "1 April 2026" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "31 March 2026" })).toBeVisible();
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
    await expect(canvas.queryByRole("button", { name: "14 March 2026" })).toBeNull();
    await expect(canvas.getByText("14")).not.toHaveAttribute("tabindex");
  },
};

export const CustomDays: Story = {
  args: {
    weekdayFormat: "ddd",
    weekendDays: [5],
    excludeDate: (date) => date === "2026-03-17",
    renderDay: (date) => (date.endsWith("-15") ? <strong>★</strong> : undefined),
    getDayAriaLabel: (date) => `${Number(date.slice(-2))} on ${date}`,
  },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas).at(0)).toBe("Mon");
    await expect(canvas.getByRole("button", { name: "17 on 2026-03-17" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "13 on 2026-03-13" })).toHaveAttribute(
      "data-weekend",
    );
    await expect(canvas.getByRole("button", { name: "15 on 2026-03-15" })).toHaveTextContent("★");
  },
};

export const EveryFirstDayOfWeek: Story = {
  render: (args) => (
    <For each={[0, 1, 2, 3, 4, 5, 6] as const}>
      {(day) => <MonthLevelGroup {...args} firstDayOfWeek={day} />}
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
        <MonthLevelGroup {...args} month={today} highlightToday />
        <MonthLevelGroup {...args} month={today} highlightToday={false} />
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

export const TwoColumns: Story = {
  args: {
    numberOfColumns: 2,
    levelControlAriaLabel: (page) =>
      `${Temporal.PlainDate.from(page).toLocaleString("en", { month: "long", year: "numeric" })}, choose a year`,
  },
  play: async ({ canvas, userEvent }) => {
    const button = (name: string) => canvas.getByRole("button", { name });
    await expect(button("March 2026, choose a year")).toHaveTextContent("March 2026");
    await expect(button("April 2026, choose a year")).toHaveTextContent("April 2026");
    await expect(canvas.getAllByRole("button", { name: "Next" })).toHaveLength(1);
    canvas.getAllByRole("button", { name: "31 March 2026" })[0].focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getAllByRole("table")[1]).toContainElement(focusedElement());
    await expect(focusedElement()).toHaveAccessibleName("1 April 2026");
  },
};

export const KeysTurnThePage: Story = {
  render: (args) => {
    const [month, setMonth] = createSignal("2026-03-14");
    const turnBy = (months: number) => () =>
      setMonth((shown) => Temporal.PlainDate.from(shown).add({ months }).toString());
    return <MonthLevelGroup {...args} month={month()} onPrevious={turnBy(-1)} onNext={turnBy(1)} />;
  },
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("button", { name: "5 April 2026" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("button", { name: "April 2026" })).toBeVisible();
    await expect(focusedElement()).toHaveAccessibleName("12 April 2026");
    await userEvent.keyboard("{PageUp}");
    await expect(focusedElement()).toHaveAccessibleName("12 March 2026");
  },
};
