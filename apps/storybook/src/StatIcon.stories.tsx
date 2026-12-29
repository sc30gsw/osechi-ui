import { Stat, type StatIconProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Stat.Icon,
  argTypes: argTypesOf(Stat.Icon),
  args: { children: "★" },
  render: (args: StatIconProps) => (
    <Stat>
      <Stat.Icon {...args} data-testid="part" />
    </Stat>
  ),
} satisfies ComponentMeta<typeof Stat.Icon>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("part")).toHaveTextContent("★");
  },
};
