import { Card, Text, Tilt, type TiltLayerProps } from "@osechi/core";
import { expect, fireEvent, waitFor } from "storybook/test";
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

export const Near: Story = {
  args: { depth: 2, shift: 30 },
  play: async ({ canvas, canvasElement }) => {
    const layer = canvas.getByText("Sencha").parentElement;
    if (layer === null) throw new Error("the text stands in no layer");
    await fireEvent.mouseMove(canvasElement, { clientX: 5000, clientY: 0 });
    await waitFor(() =>
      expect(new DOMMatrix(getComputedStyle(layer).transform).m41).toBeCloseTo(60),
    );
  },
};
