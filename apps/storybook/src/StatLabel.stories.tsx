import { Stat, type StatLabelProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Stat.Label,
  argTypes: argTypesOf(Stat.Label),
  args: { children: "Revenue" },
  render: (args: StatLabelProps) => (
    <Stat>
      <Stat.Label {...args} data-testid="part" />
    </Stat>
  ),
} satisfies ComponentMeta<typeof Stat.Label>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("part")).toHaveTextContent("Revenue");
  },
};
