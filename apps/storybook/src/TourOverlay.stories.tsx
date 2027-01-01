import { Tour } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { TourScene } from "#/tour-scene.tsx";
import { drawnPart, partOf, started } from "#/tour-plays.ts";

const meta = {
  component: Tour.Overlay,
  argTypes: argTypesOf(Tour.Overlay),
  render: (args) => <TourScene overlay={args} />,
} satisfies ComponentMeta<typeof Tour.Overlay>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const WithAColour: Story = {
  args: { color: "rgb(20 60 120 / 0.7)" },
  play: async ({ canvas }) => {
    await started(canvas);
    const layer = drawnPart("overlay").querySelector(":scope > rect");
    await expect(layer && getComputedStyle(layer).fill).toBe("rgba(20, 60, 120, 0.7)");
  },
};

export const WithoutAHole: Story = {
  args: { targetRect: null },
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(partOf("spotlight")).toBeNull();
  },
};

export const WithAHole: Story = {
  args: { targetRect: { top: 40, left: 60, width: 120, height: 40 } },
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(drawnPart("spotlight")).toHaveAttribute("x", "52");
  },
};

export const LetsThePressThrough: Story = {
  args: { withInteraction: true },
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(drawnPart("overlay")).toHaveStyle({ pointerEvents: "none" });
  },
};

export const TakesThePress: Story = {
  args: { withInteraction: false },
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(drawnPart("overlay")).toHaveStyle({ pointerEvents: "auto" });
  },
};
