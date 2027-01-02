import { Tour } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { TourScene } from "#/tour-scene.tsx";
import { drawnPart, isOver, press, isOnStep, started } from "#/tour-plays.ts";

const meta = {
  component: Tour.Navigation,
  argTypes: argTypesOf(Tour.Navigation),
  render: (args) => <TourScene navigation={args} />,
} satisfies ComponentMeta<typeof Tour.Navigation>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const GoesOn: Story = {
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(drawnPart("stepCounter")).toHaveAttribute("aria-live", "polite");
    await press("Next");
    await isOnStep(2);
  },
};

export const Ends: Story = {
  play: async ({ canvas }) => {
    await started(canvas);
    await press("Skip");
    await isOver();
  },
};
