import { Stat, type StatDiffProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Stat.Diff,
  argTypes: argTypesOf(Stat.Diff),
  args: { value: 4.1 },
  render: (args: StatDiffProps) => (
    <Stat>
      <Stat.Diff {...args} data-testid="part" />
    </Stat>
  ),
} satisfies ComponentMeta<typeof Stat.Diff>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { positiveDirection: "up", withIcon: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("part")).toHaveTextContent("+4.1% increase");
    await expect(canvas.getByTestId("part")).toHaveAttribute("data-sentiment", "positive");
    await expect(canvas.getByTestId("part").querySelector("svg")).not.toBeNull();
  },
};

export const LessIsBetter: Story = {
  args: { positiveDirection: "down" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("part")).toHaveAttribute("data-sentiment", "negative");
  },
};

export const NeitherIsBetter: Story = {
  args: { positiveDirection: "none" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("part")).toHaveAttribute("data-sentiment", "neutral");
  },
};

export const OwnContent: Story = {
  args: { children: "as last month" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("part")).toHaveTextContent("as last month");
  },
};

export const OwnWords: Story = {
  args: { formatter: (diff) => `${diff} points`, labels: { increase: "more" }, withIcon: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("part")).toHaveTextContent("4.1 points more");
    await expect(canvas.getByTestId("part").querySelector("svg")).toBeNull();
  },
};

const everyPositiveDirection = everyValueOf(meta, "positiveDirection", {
  observe: {
    name: "what the change means",
    of: (container) => [
      [container.querySelector("[data-testid=part]")?.getAttribute("data-sentiment") ?? "none"],
    ],
  },
});

export const EveryPositiveDirection: Story = {
  ...everyPositiveDirection,
  play: everyPositiveDirection.play,
};
