import { EmptyState, type EmptyStateIndicatorProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: EmptyState.Indicator,
  argTypes: argTypesOf(EmptyState.Indicator),
  args: { children: "☕" },
  render: (args: EmptyStateIndicatorProps) => (
    <EmptyState>
      <EmptyState.Indicator {...args} />
      <EmptyState.Title>No orders</EmptyState.Title>
    </EmptyState>
  ),
} satisfies ComponentMeta<typeof EmptyState.Indicator>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const indicator = canvas.getByText("☕");
    await expect(indicator).toHaveAttribute("aria-hidden", "true");
    await expect(getComputedStyle(indicator).fontSize).toBe("48px");
  },
};
