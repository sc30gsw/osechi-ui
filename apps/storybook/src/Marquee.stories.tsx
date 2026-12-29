import { Badge, Button, Marquee, type MarqueeProps } from "@osechi/core";
import { expect, userEvent } from "storybook/test";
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

const rootOf = (canvasElement: Element) => {
  const root = canvasElement.querySelector('[class*="Marquee-root"]');
  if (root === null) throw new Error("the story shows no Marquee");
  return root;
};

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { playing: true, reverse: false },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByText("Sencha").length).toBeGreaterThan(3);
    await expect(contentOf(canvasElement).animationPlayState).toBe("running");
    await expect(contentOf(canvasElement).animationDirection).toBe("normal");
  },
};

export const TheOtherWay: Story = {
  args: { reverse: true },
  play: async ({ canvasElement }) => {
    await expect(contentOf(canvasElement).animationDirection).toBe("reverse");
  },
};

const withButtons = (args: MarqueeProps) => (
  <Marquee {...args}>
    <Button>Buy Sencha</Button>
    <Button>Buy Matcha</Button>
  </Marquee>
);

export const StopsWhileInUse: Story = {
  args: { pauseOnHover: true },
  render: withButtons,
  play: async ({ canvasElement }) => {
    await expect(contentOf(canvasElement).animationPlayState).toBe("running");
    await userEvent.tab();
    await expect(contentOf(canvasElement).animationPlayState).toBe("paused");
  },
};

export const KeepsMoving: Story = {
  args: { pauseOnHover: false },
  render: withButtons,
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await expect(rootOf(canvasElement).contains(document.activeElement)).toBe(true);
    await expect(contentOf(canvasElement).animationPlayState).toBe("running");
  },
};

export const FadesOfItsOwn: Story = {
  args: { fadeEdges: true, fadeEdgeColor: "gray.1", fadeEdgeSize: 80, gap: "xl", repeat: 6 },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(rootOf(canvasElement), "::before").width).toBe("80px");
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
    await expect(getComputedStyle(rootOf(canvasElement), "::before").content).toBe("none");
  },
};

const everyOrientation = everyValueOf(meta, "orientation", {
  observe: {
    name: "the direction the children are laid out in",
    of: (container) => [[contentOf(container).flexDirection]],
  },
});

export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };
