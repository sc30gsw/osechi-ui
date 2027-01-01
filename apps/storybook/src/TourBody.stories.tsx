import { Tour } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { TourScene } from "#/tour-scene.tsx";
import { started } from "#/tour-plays.ts";

const meta = {
  component: Tour.Body,
  argTypes: argTypesOf(Tour.Body),
  render: (args) => <TourScene body={args} />,
} satisfies ComponentMeta<typeof Tour.Body>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const DescribesTheTooltip: Story = {
  args: { children: "Your page is kept for a month." },
  play: async ({ canvas }) => {
    await expect(await started(canvas)).toHaveAccessibleDescription(
      "Your page is kept for a month.",
    );
  },
};
