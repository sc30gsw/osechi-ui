import { ActionBar, Box, Button } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: ActionBar.Divider,
  argTypes: argTypesOf(ActionBar.Divider),
  render: (args) => (
    <Box h={120} style={{ contain: "paint" }}>
      <ActionBar opened withinPortal={false} aria-label="Selected rows">
        3 selected
        <ActionBar.Divider {...args} />
        <Button>Delete</Button>
      </ActionBar>
    </Box>
  ),
} satisfies ComponentMeta<typeof ActionBar.Divider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const BetweenTheCountAndTheActions: Story = {
  play: async () => {
    const line = screen.getByRole("separator");
    await expect(line).toHaveAttribute("aria-orientation", "vertical");
    await expect(getComputedStyle(line).width).toBe("1px");
  },
};
