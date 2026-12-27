import { Timer, type TimerControlProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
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

type Canvas = ReturnType<typeof within>;

const running = (args: TimerControlProps) => (
  <Timer autoStart countdown startMs={90_000}>
    <Timer.Segment type="seconds" />
    <Timer.Control {...args} />
    <Timer.Control action="pause">Hold</Timer.Control>
  </Timer>
);

const shows = (canvas: Canvas, seconds: string) =>
  waitFor(() => expect(canvas.getByRole("timer")).toHaveTextContent(seconds), { timeout: 3000 });

const press = (canvas: Canvas, name: string) =>
  userEvent.click(canvas.getByRole("button", { name }));

const aTickLater = () => new Promise((resolve) => setTimeout(resolve, 1200));

export const Pauses: Story = {
  args: { action: "pause" },
  render: running,
  play: async ({ canvas }) => {
    await shows(canvas, "29");
    await press(canvas, "Go");
    await aTickLater();
    await shows(canvas, "29");
  },
};

export const Resumes: Story = {
  args: { action: "resume" },
  render: running,
  play: async ({ canvas }) => {
    await shows(canvas, "29");
    await press(canvas, "Hold");
    await press(canvas, "Go");
    await shows(canvas, "28");
    await expect(canvas.getByRole("button", { name: "Go" })).toHaveAttribute(
      "data-action",
      "resume",
    );
  },
};

export const Resets: Story = {
  args: { action: "reset" },
  render: running,
  play: async ({ canvas }) => {
    await shows(canvas, "29");
    await press(canvas, "Go");
    await shows(canvas, "30");
    await aTickLater();
    await shows(canvas, "30");
  },
};

export const Restarts: Story = {
  args: { action: "restart" },
  render: running,
  play: async ({ canvas }) => {
    await shows(canvas, "29");
    await press(canvas, "Go");
    await shows(canvas, "30");
    await shows(canvas, "29");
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
