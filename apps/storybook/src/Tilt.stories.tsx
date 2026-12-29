import { Card, Text, Tilt, type TiltProps, Title } from "@osechi/core";
import { expect, fireEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Tilt,
  argTypes: argTypesOf(Tilt),
  render: (args: TiltProps) => (
    <Tilt {...args}>
      <Card w={260}>
        <Tilt.Layer depth={0.8}>
          <Title order={3}>Sencha</Title>
        </Tilt.Layer>
        <Tilt.Layer depth={0.3}>
          <Text>Picked in May</Text>
        </Tilt.Layer>
      </Card>
    </Tilt>
  ),
} satisfies ComponentMeta<typeof Tilt>;

export default meta;

type Story = ComponentStory<typeof meta>;

const partOf = (root: Element, part: "root" | "content" | "glare") => {
  const found = root.querySelector(`[class*="Tilt-${part}"]`);
  if (found === null) throw new Error(`the story shows no ${part}`);
  return found;
};

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const root = partOf(canvasElement, "root");
    const flat = getComputedStyle(partOf(canvasElement, "content")).transform;
    const { left, top } = root.getBoundingClientRect();
    await fireEvent.mouseMove(root, { clientX: left + 1, clientY: top + 1 });
    await waitFor(() =>
      expect(getComputedStyle(partOf(canvasElement, "content")).transform).not.toBe(flat),
    );
  },
};

export const WithGlare: Story = {
  args: { withGlare: true, radius: "xl" },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(partOf(canvasElement, "glare")).pointerEvents).toBe("none");
  },
};
