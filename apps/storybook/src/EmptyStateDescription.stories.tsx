import { EmptyState, type EmptyStateDescriptionProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: EmptyState.Description,
  argTypes: argTypesOf(EmptyState.Description),
  args: { children: "Your orders appear here." },
  render: (args: EmptyStateDescriptionProps) => (
    <EmptyState>
      <EmptyState.Title>No orders</EmptyState.Title>
      <EmptyState.Description {...args} />
    </EmptyState>
  ),
} satisfies ComponentMeta<typeof EmptyState.Description>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Your orders appear here.").tagName).toBe("P");
  },
};
