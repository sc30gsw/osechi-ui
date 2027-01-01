import { EmptyState, type EmptyStateActionsProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: EmptyState.Actions,
  argTypes: argTypesOf(EmptyState.Actions),
  args: { children: "Refresh" },
  render: (args: EmptyStateActionsProps) => (
    <EmptyState>
      <EmptyState.Title>No orders</EmptyState.Title>
      <EmptyState.Actions {...args} />
    </EmptyState>
  ),
} satisfies ComponentMeta<typeof EmptyState.Actions>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("Refresh")).flexWrap).toBe("wrap");
  },
};
