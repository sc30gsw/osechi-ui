import { createTimer, Timer } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Timer,
  argTypes: argTypesOf(Timer),
  args: { startMs: 90_000, "aria-label": "Tea" },
} satisfies ComponentMeta<typeof Timer>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { autoStart: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer", { name: "Tea" })).toHaveTextContent("00:01:30");
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await expect(canvas.getByRole("timer")).toHaveTextContent("00:01:30");
  },
};

export const Stopwatch: Story = {
  args: { startMs: 0, autoStart: true, countdown: false },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole("timer")).toHaveTextContent("00:00:01"), {
      timeout: 3000,
    });
  },
};

export const Countdown: Story = {
  args: { autoStart: true, countdown: true, onTick: fn() },
  play: async ({ canvas, args }) => {
    await waitFor(() => expect(canvas.getByRole("timer")).toHaveTextContent("00:01:29"), {
      timeout: 3000,
    });
    await expect(args.onTick).toHaveBeenCalledWith(
      expect.objectContaining({ minutes: 1, seconds: 29 }),
    );
  },
};

export const StopsAtItsTarget: Story = {
  args: {
    startMs: 0,
    autoStart: true,
    interval: 50,
    targetMs: 250,
    format: "ss.SSS",
    onComplete: fn(),
  },
  play: async ({ canvas, args }) => {
    await waitFor(() => expect(args.onComplete).toHaveBeenCalledTimes(1));
    await expect(canvas.getByRole("timer")).toHaveTextContent("00.250");
  },
};

export const Format: Story = {
  args: { startMs: 93_784_005, format: "D:HH:mm:ss.SSS" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("1:02:03:04.005");
  },
};

export const WithControls: Story = {
  args: { countdown: true },
  render: (args) => (
    <Timer {...args}>
      <Timer.Segment type="minutes" />
      <Timer.Separator />
      <Timer.Segment type="seconds" />
      <Timer.Control action="start">Start</Timer.Control>
      <Timer.Control action="pause">Pause</Timer.Control>
      <Timer.Control action="reset">Reset</Timer.Control>
    </Timer>
  ),
  play: async ({ canvas }) => {
    const seconds = () => canvas.getByText(/^\d\d$/, { selector: "[data-segment=seconds]" });
    await userEvent.click(canvas.getByRole("button", { name: "Start" }));
    await waitFor(() => expect(seconds()).toHaveTextContent("29"), { timeout: 3000 });
    await userEvent.click(canvas.getByRole("button", { name: "Pause" }));
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(seconds()).toHaveTextContent("30"));
  },
};

export const WithController: Story = {
  render: (args) => {
    const timer = createTimer({ countdown: true, startMs: 5000 });
    return (
      <div>
        <Timer {...args} controller={timer} />
        <button type="button" onClick={() => (timer.running() ? timer.pause() : timer.start())}>
          {timer.running() ? "Pause" : "Start"}
        </button>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer")).toHaveTextContent("00:00:05");
    await userEvent.click(canvas.getByRole("button", { name: "Start" }));
    await waitFor(() => expect(canvas.getByRole("timer")).toHaveTextContent("00:00:04"), {
      timeout: 3000,
    });
    await userEvent.click(canvas.getByRole("button", { name: "Pause" }));
  },
};
