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

const turnOf = (canvasElement: Element) => {
  const { m13 } = new DOMMatrix(getComputedStyle(partOf(canvasElement, "content")).transform);
  return Math.round((Math.asin(-m13) * 180) / Math.PI) || 0;
};

const pointAtTheRight = async (root: Element) => {
  const { height, right, top } = root.getBoundingClientRect();
  await fireEvent.mouseMove(root, { clientX: right, clientY: top + height / 2 });
};

export const Default: Story = {
  args: { resetOnLeave: true, trackWindow: false, withGlare: false },
  play: async ({ canvasElement }) => {
    const root = partOf(canvasElement, "root");
    await fireEvent.mouseMove(document.body, { clientX: 5000 });
    await new Promise(requestAnimationFrame);
    await expect(getComputedStyle(root).getPropertyValue("--tilt-x")).toBe("0");
    await expect(root).not.toHaveAttribute("data-track-window");
    await expect(root.querySelector('[class*="Tilt-glare"]')).toBeNull();
    await pointAtTheRight(root);
    await waitFor(() => expect(turnOf(canvasElement)).toBe(15));
    await fireEvent.mouseLeave(root);
    await waitFor(() => expect(turnOf(canvasElement)).toBe(0));
  },
};

export const StaysTurned: Story = {
  args: {
    maxRotate: 30,
    perspective: 600,
    resetOnLeave: false,
    resetTransitionDuration: 0,
    transitionDuration: 0,
  },
  play: async ({ canvasElement }) => {
    const root = partOf(canvasElement, "root");
    await pointAtTheRight(root);
    await waitFor(() => expect(turnOf(canvasElement)).toBe(30));
    await fireEvent.mouseLeave(root);
    await new Promise(requestAnimationFrame);
    await expect(turnOf(canvasElement)).toBe(30);
  },
};

export const FollowsAnywhere: Story = {
  args: { trackWindow: true },
  play: async ({ canvasElement }) => {
    const { height, top } = partOf(canvasElement, "root").getBoundingClientRect();
    await fireEvent.mouseMove(document.body, { clientX: 5000, clientY: top + height / 2 });
    await waitFor(() => expect(turnOf(canvasElement)).toBe(15));
  },
};

export const WithGlare: Story = {
  args: { withGlare: true, radius: "xl" },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(partOf(canvasElement, "glare")).pointerEvents).toBe("none");
  },
};
