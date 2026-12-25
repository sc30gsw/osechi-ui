import { QuarterLevelGroup } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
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

const meta = {
  component: QuarterLevelGroup,
  argTypes: argTypesOf(QuarterLevelGroup),
  args: { year: "2026-03-14" },
} satisfies ComponentMeta<typeof QuarterLevelGroup>;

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
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "2026" })).toBeVisible();
    await expect(canvas.getAllByRole("button")).toHaveLength(7);
    await expectPlainLevel({ canvas });
  },
};

export const TurnsDisabled: Story = { args: turnsDisabled.args, play: turnsDisabled.play };

const named = namedHeader("2026");

export const NamedHeader: Story = { args: named.args, play: named.play };

export const NoCellSpacing: Story = { args: noCellSpacing.args, play: noCellSpacing.play };

const pressed = fn();

export const Presses: Story = {
  args: {
    onPrevious: () => pressed("previous"),
    onNext: () => pressed("next"),
    onLevelClick: () => pressed("level"),
    getQuarterControlProps: (date) => ({
      selected: date === "2026-01-01",
      onClick: () => pressed(date),
    }),
  },
  play: async ({ canvas, userEvent }) => {
    pressed.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await userEvent.click(canvas.getByRole("button", { name: "2026" }));
    await userEvent.click(canvas.getByRole("button", { name: "Q1", pressed: true }));
    await expect(pressed.mock.calls.flat()).toEqual(["previous", "next", "level", "2026-01-01"]);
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
    await expect(canvas.getByText("2026")).toBeVisible();
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "560px" }}>
      <QuarterLevelGroup {...args} />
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
    await expect(canvas.queryByRole("button", { name: "2026" })).toBeNull();
    await expect(canvas.getByText("2026")).toBeVisible();
  },
};

export const Formats: Story = {
  args: { yearLabelFormat: "YY", quartersListFormat: (date) => `From ${date}` },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "26" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "From 2026-04-01" })).toBeVisible();
  },
};

export const TwoColumns: Story = {
  args: { numberOfColumns: 2, levelControlAriaLabel: (page) => `Choose a level, ${page}` },
  play: async ({ canvas, userEvent }) => {
    const level = (date: string) => canvas.getByLabelText(`Choose a level, ${date}`);
    await expect(level("2026-03-14")).toHaveTextContent("2026");
    await expect(level("2027-03-14")).toHaveTextContent("2027");
    await expect(canvas.getAllByRole("button", { name: "Next" })).toHaveLength(1);
    canvas.getAllByRole("button", { name: "Q4" })[0].focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getAllByRole("table")[1]).toContainElement(focusedElement());
    await expect(focusedElement()).toHaveTextContent("Q1");
  },
};

export const KeysTurnThePage: Story = {
  render: (args) => {
    const [year, setYear] = createSignal("2026-03-14");
    const turnBy = (months: number) => () =>
      setYear((shown) => Temporal.PlainDate.from(shown).add({ months }).toString());
    return (
      <QuarterLevelGroup {...args} year={year()} onPrevious={turnBy(-12)} onNext={turnBy(12)} />
    );
  },
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("button", { name: "Q4" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByText("2027")).toBeVisible();
    await expect(focusedElement()).toHaveTextContent("Q1");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByText("2026")).toBeVisible();
    await expect(focusedElement()).toHaveTextContent("Q4");
  },
};
