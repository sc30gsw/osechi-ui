import { Tour } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { TourScene } from "#/tour-scene.tsx";
import { started } from "#/tour-plays.ts";

const meta = {
  component: Tour.Title,
  argTypes: argTypesOf(Tour.Title),
  render: (args) => <TourScene title={args} />,
} satisfies ComponentMeta<typeof Tour.Title>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const NamesTheTooltip: Story = {
  args: { children: "Save your page" },
  play: async ({ canvas }) => {
    await expect(await started(canvas)).toHaveAccessibleName("Save your page");
  },
};
