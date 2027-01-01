import { Timer, type TimerSegmentProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Timer.Segment,
  argTypes: argTypesOf(Timer.Segment),
  args: { type: "hours" },
  render: (args: TimerSegmentProps) => (
    <Timer startMs={93_784_005}>
      <Timer.Segment {...args} />
    </Timer>
  ),
} satisfies ComponentMeta<typeof Timer.Segment>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("02");
  },
};

export const Days: Story = {
  args: { type: "days" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("01");
  },
};

export const Minutes: Story = {
  args: { type: "minutes" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("03");
  },
};

export const Seconds: Story = {
  args: { type: "seconds" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("04");
  },
};

export const Milliseconds: Story = {
  args: { type: "milliseconds" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("005");
  },
};

export const Pad: Story = {
  args: { pad: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent(/^2$/);
  },
};

const everyType = everyValueOf(meta, "type", {
  observe: {
    name: "the number it shows",
    of: (container) => [[container.textContent]],
  },
});

export const EveryType: Story = { ...everyType, play: everyType.play };
