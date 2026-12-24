import { QuarterLevel } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { noTurns, turnsDisabled } from "#/calendar-header-plays.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { expectPlainLevel, namedHeader, noCellSpacing } from "#/date-level-plays.ts";

const meta = {
  component: QuarterLevel,
  argTypes: argTypesOf(QuarterLevel),
  args: { year: "2026-03-14" },
} satisfies ComponentMeta<typeof QuarterLevel>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: {
    previousDisabled: false,
    nextDisabled: false,
    withPrevious: true,
    withNext: true,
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

export const NoTurns: Story = { args: noTurns.args, play: noTurns.play };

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
      <QuarterLevel {...args} />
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
