import { Timer, type TimerControlProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Timer.Control,
  argTypes: argTypesOf(Timer.Control),
  args: { action: "start", children: "Go" },
  render: (args: TimerControlProps) => (
    <Timer countdown startMs={90_000}>
      <Timer.Segment type="seconds" />
      <Timer.Control {...args} />
    </Timer>
  ),
} satisfies ComponentMeta<typeof Timer.Control>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Starts: Story = {
  args: { onClick: fn() },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Go" }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(canvas.getByRole("timer")).toHaveTextContent("29"), {
      timeout: 3000,
    });
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Go" })).toBeDisabled();
  },
};

const everyAction = everyValueOf(meta, "action", {
  observe: {
    name: "the action each control is marked with",
    of: (container) => [[container.querySelector("button")?.dataset.action ?? "none"]],
  },
});

export const EveryAction: Story = { ...everyAction, play: everyAction.play };
