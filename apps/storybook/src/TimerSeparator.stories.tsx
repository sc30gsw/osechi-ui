import { Timer, type TimerSeparatorProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Timer.Separator,
  argTypes: argTypesOf(Timer.Separator),
  render: (args: TimerSeparatorProps) => (
    <Timer startMs={90_000}>
      <Timer.Segment type="minutes" />
      <Timer.Separator {...args} />
      <Timer.Segment type="seconds" />
    </Timer>
  ),
} satisfies ComponentMeta<typeof Timer.Separator>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("01:30");
  },
};

export const WithItsOwnText: Story = {
  args: { children: "min" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("01min30");
  },
};
