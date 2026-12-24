import { Skeleton } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Skeleton,
  argTypes: argTypesOf(Skeleton),
  args: { children: "Your order ships today" },
  render: (args) => <Skeleton {...args} data-testid="skeleton" />,
} satisfies ComponentMeta<typeof Skeleton>;

export default meta;

type Story = ComponentStory<typeof meta>;

const layer = (element: HTMLElement, pseudo: "::before" | "::after") =>
  getComputedStyle(element, pseudo);

export const Configurator: Story = configuratorOf(meta);

export const Loading: Story = {
  args: { visible: true },
  play: async ({ canvas }) => {
    const skeleton = canvas.getByTestId("skeleton");
    await expect(skeleton).toHaveAttribute("data-visible");
    await expect(layer(skeleton, "::before").content).not.toBe("none");
  },
};

export const Loaded: Story = {
  args: { visible: false },
  play: async ({ canvas }) => {
    const skeleton = canvas.getByTestId("skeleton");
    await expect(skeleton).not.toHaveAttribute("data-visible");
    await expect(layer(skeleton, "::before").content).toBe("none");
    await expect(skeleton).toHaveTextContent("Your order ships today");
  },
};

export const Sized: Story = {
  args: { width: 240, height: 48, radius: "xl" },
  play: async ({ canvas }) => {
    const skeleton = canvas.getByTestId("skeleton");
    const { width, height } = skeleton.getBoundingClientRect();
    await expect([width, height]).toEqual([240, 48]);
    await expect(getComputedStyle(skeleton).borderTopLeftRadius).toBe("12px");
  },
};

export const Circle: Story = {
  args: { circle: true, height: 64, children: undefined },
  play: async ({ canvas }) => {
    const skeleton = canvas.getByTestId("skeleton");
    const { width, height } = skeleton.getBoundingClientRect();
    await expect([width, height]).toEqual([64, 64]);
    await expect(getComputedStyle(skeleton).borderTopLeftRadius).toBe("1000px");
  },
};

export const Still: Story = {
  args: { animate: false },
  play: async ({ canvas }) => {
    const skeleton = canvas.getByTestId("skeleton");
    await expect(skeleton).not.toHaveAttribute("data-animate");
    await expect(layer(skeleton, "::after").animationName).toBe("none");
  },
};

export const EveryVisible: Story = {
  ...everyValueOf(meta, "visible"),
  play: everyValueOf(meta, "visible").play,
};

export const EveryAnimate: Story = {
  ...everyValueOf(meta, "animate"),
  play: everyValueOf(meta, "animate").play,
};

export const EveryCircle: Story = {
  ...everyValueOf(meta, "circle", { args: { height: 64 } }),
  play: everyValueOf(meta, "circle", { args: { height: 64 } }).play,
};
