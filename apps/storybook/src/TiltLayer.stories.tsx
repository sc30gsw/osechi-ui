import { Card, Text, Tilt, type TiltLayerProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Tilt.Layer,
  argTypes: argTypesOf(Tilt.Layer),
  render: (args: TiltLayerProps) => (
    <Tilt trackWindow>
      <Card w={260}>
        <Tilt.Layer {...args}>
          <Text>Sencha</Text>
        </Tilt.Layer>
        <Text>Picked in May</Text>
      </Card>
    </Tilt>
  ),
} satisfies ComponentMeta<typeof Tilt.Layer>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Sencha")).toBeVisible();
  },
};
