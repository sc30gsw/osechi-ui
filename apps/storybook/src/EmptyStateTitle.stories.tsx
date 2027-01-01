import { EmptyState, type EmptyStateTitleProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: EmptyState.Title,
  argTypes: argTypesOf(EmptyState.Title),
  args: { children: "No orders" },
  render: (args: EmptyStateTitleProps) => (
    <EmptyState>
      <EmptyState.Title {...args} />
      <EmptyState.Description>Your orders appear here.</EmptyState.Description>
    </EmptyState>
  ),
} satisfies ComponentMeta<typeof EmptyState.Title>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("heading")).toBeNull();
    await expect(getComputedStyle(canvas.getByText("No orders")).fontWeight).toBe("600");
  },
};

export const Heading: Story = {
  args: { order: 2 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 2 })).toHaveTextContent("No orders");
  },
};

const everyOrder = everyValueOf(meta, "order", {
  observe: {
    name: "the element",
    of: (container) => [
      [container.querySelector(`.${EmptyState.Title.classes.root}`)?.tagName ?? "none"],
    ],
  },
});

export const EveryOrder: Story = { ...everyOrder, play: everyOrder.play };
