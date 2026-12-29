import { Stat } from "@osechi/core";
import { expect, fn, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Stat.Countdown,
  argTypes: argTypesOf(Stat.Countdown),
  args: { label: "Ends in", value: 0 },
} satisfies ComponentMeta<typeof Stat.Countdown>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const valueIn = (canvasElement: Element) =>
  canvasElement.querySelector(".osechi-Stat-value")?.textContent;

export const Finished: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("Ends in")).toBeVisible();
    await expect(valueIn(canvasElement)).toBe("00:00:00");
  },
};

export const CountsDown: Story = {
  args: { onFinish: fn(), onTick: fn() },
  render: (args) => <Stat.Countdown {...args} value={Date.now() + 2000} />,
  play: async ({ args, canvasElement }) => {
    await waitFor(() => expect(valueIn(canvasElement)).toBe("00:00:01"), { timeout: 3000 });
    await waitFor(() => expect(args.onFinish).toHaveBeenCalledTimes(1), { timeout: 3000 });
    await expect(args.onTick).toHaveBeenCalled();
    await expect(valueIn(canvasElement)).toBe("00:00:00");
  },
};

export const Format: Story = {
  args: { format: "D [days] HH [h]", size: "xl", icon: "★" },
  render: (args) => <Stat.Countdown {...args} value={Date.now() + 50 * 3_600_000} />,
  play: async ({ canvasElement }) => {
    await expect(valueIn(canvasElement)).toBe("2 days 02 h");
  },
};

export const AroundTheTime: Story = {
  args: { color: "blue", prefix: "in ", suffix: " h" },
  play: async ({ canvasElement }) => {
    await expect(valueIn(canvasElement)).toBe("in 00:00:00 h");
  },
};
