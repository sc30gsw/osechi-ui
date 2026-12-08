import { Box, Space } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Space,
  argTypes: argTypesOf(Space),
  args: { h: "xl" },
  render: (args) => (
    <>
      <Box>Above the space</Box>
      <Space {...args} />
      <Box>Below the space</Box>
    </>
  ),
} satisfies ComponentMeta<typeof Space>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Vertical: Story = {};
