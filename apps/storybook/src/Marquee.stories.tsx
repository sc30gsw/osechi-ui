import { Badge, Marquee, type MarqueeProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Marquee,
  argTypes: argTypesOf(Marquee),
  args: { duration: 20_000, mah: 160 },
  render: (args: MarqueeProps) => (
    <Marquee {...args}>
      <Badge size="lg">Sencha</Badge>
      <Badge size="lg">Matcha</Badge>
      <Badge size="lg">Hojicha</Badge>
    </Marquee>
  ),
} satisfies ComponentMeta<typeof Marquee>;

export default meta;

type Story = ComponentStory<typeof meta>;

const contentOf = (root: Element) => {
  const content = root.querySelector('[class*="Marquee-content"]');
  if (content === null) throw new Error("the story shows no Marquee");
  return getComputedStyle(content);
};

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByText("Sencha").length).toBeGreaterThan(3);
    await expect(contentOf(canvasElement).animationPlayState).toBe("running");
  },
};

export const Paused: Story = {
  args: { playing: false },
  play: async ({ canvasElement }) => {
    await expect(contentOf(canvasElement).animationPlayState).toBe("paused");
  },
};

export const WithoutFades: Story = {
  args: { fadeEdges: false },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[class*="Marquee-root"]');
    await expect(root === null || getComputedStyle(root, "::before").content).toBe("none");
  },
};

const everyOrientation = everyValueOf(meta, "orientation", {
  observe: {
    name: "the direction the children are laid out in",
    of: (container) => [[contentOf(container).flexDirection]],
  },
});

export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };
