import { Stat, type StatValueProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Stat.Value,
  argTypes: argTypesOf(Stat.Value),
  args: { children: "1,340.50", prefix: "$", suffix: "USD" },
  render: (args: StatValueProps) => (
    <Stat>
      <Stat.Value {...args} data-testid="part" />
    </Stat>
  ),
} satisfies ComponentMeta<typeof Stat.Value>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("part")).toHaveTextContent("$1,340.50USD");
  },
};
