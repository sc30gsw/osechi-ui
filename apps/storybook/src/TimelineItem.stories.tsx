import { Timeline, type TimelineItemProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Timeline.Item,
  argTypes: argTypesOf(Timeline.Item),
  args: { title: "Ordered", children: "At nine" },
  render: (args: TimelineItemProps) => (
    <Timeline active={1}>
      <Timeline.Item {...args} data-testid="item" />
      <Timeline.Item title="Packed">At noon</Timeline.Item>
    </Timeline>
  ),
} satisfies ComponentMeta<typeof Timeline.Item>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { alternate: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("item")).toHaveTextContent("OrderedAt nine");
    await expect(canvas.getByTestId("item")).toHaveAttribute("data-active");
  },
};

export const ReachedAlone: Story = {
  args: { active: true, lineActive: false, index: 5 },
  play: async ({ canvas }) => {
    const item = canvas.getByTestId("item");
    await expect(item).toHaveAttribute("data-active");
    await expect(item).not.toHaveAttribute("data-line-active");
  },
};

export const LineAlone: Story = {
  args: { active: false, lineActive: true },
  play: async ({ canvas }) => {
    const item = canvas.getByTestId("item");
    await expect(item).not.toHaveAttribute("data-active");
    await expect(item).toHaveAttribute("data-line-active");
  },
};

export const WithBullet: Story = {
  args: { bullet: "★", color: "green", radius: "sm" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("★")).toHaveAttribute("data-with-child");
  },
};

export const Opposite: Story = {
  args: { opposite: "9:00" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("9:00")).toBeVisible();
  },
};

const everyLineVariant = everyValueOf(meta, "lineVariant", {
  observe: {
    name: "how the line is drawn",
    of: (container) => {
      const item = container.querySelector("[data-testid=item]");
      return [[item === null ? "none" : getComputedStyle(item, "::before").borderInlineStartStyle]];
    },
  },
});

export const EveryLineVariant: Story = { ...everyLineVariant, play: everyLineVariant.play };

const everyAlternate = everyValueOf(meta, "alternate", {
  args: { opposite: "9:00" },
  observe: {
    name: "the side the opposite text is turned to",
    of: (container) => {
      const opposite = container.querySelector("[data-opposite]");
      return [[opposite === null ? "none" : getComputedStyle(opposite).textAlign]];
    },
  },
});

export const EveryAlternate: Story = { ...everyAlternate, play: everyAlternate.play };
