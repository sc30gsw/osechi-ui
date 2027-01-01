import { Button, Progress } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { drawnUntil } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Progress,
  argTypes: argTypesOf(Progress),
  args: { value: 40, "aria-label": "Upload" },
} satisfies ComponentMeta<typeof Progress>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const bar = (canvas: Canvas) => canvas.getByRole("progressbar", { name: "Upload" });

const lookOf = (element: HTMLElement) => getComputedStyle(element);

function trackOf(element: HTMLElement): HTMLElement {
  const track = element.parentElement;
  if (track === null) throw new Error("the bar has no track");
  return track;
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const filled = bar(canvas);
    await expect(filled).toHaveAttribute("aria-valuenow", "40");
    const { width, height } = trackOf(filled).getBoundingClientRect();
    await expect(filled.getBoundingClientRect().width / width).toBeCloseTo(0.4, 2);
    await expect(height).toBe(8);
  },
};

export const ReportsAChange: Story = {
  args: { transitionDuration: 200 },
  render: (args) => {
    const [value, setValue] = createSignal(20);
    return (
      <>
        <Progress {...args} value={value()} />
        <Button mt="md" onClick={() => setValue(80)}>
          Finish the upload
        </Button>
      </>
    );
  },
  play: async ({ canvas }) => {
    const filled = bar(canvas);
    await expect(lookOf(filled).transitionDuration).toBe("0.2s");
    await userEvent.click(canvas.getByRole("button", { name: "Finish the upload" }));
    await expect(filled).toHaveAttribute("aria-valuenow", "80");
    const { width } = trackOf(filled).getBoundingClientRect();
    await drawnUntil(
      () => Math.abs(filled.getBoundingClientRect().width / width - 0.8) < 0.005,
      "the bar does not fill 80% of its track",
    );
  },
};

export const SizeRadiusAndColor: Story = {
  args: { size: 20, radius: 5, color: "rgb(192, 38, 38)" },
  play: async ({ canvas }) => {
    const track = trackOf(bar(canvas));
    await expect(track.getBoundingClientRect().height).toBe(20);
    await expect(lookOf(track).borderTopLeftRadius).toBe("5px");
    await expect(lookOf(bar(canvas)).backgroundColor).toBe("rgb(192, 38, 38)");
  },
};

export const Shine: Story = {
  args: { shine: true },
  play: async ({ canvas }) => {
    await expect(lookOf(bar(canvas)).backgroundImage).not.toBe("none");
  },
};

export const WithoutShine: Story = {
  args: { shine: false },
  play: async ({ canvas }) => {
    await expect(lookOf(bar(canvas)).backgroundImage).toBe("none");
  },
};

export const Animated: Story = {
  args: { animated: true },
  play: async ({ canvas }) => {
    await expect(lookOf(bar(canvas)).animationName).not.toBe("none");
  },
};

export const Still: Story = {
  args: { animated: false },
  play: async ({ canvas }) => {
    await expect(lookOf(bar(canvas)).animationName).toBe("none");
  },
};

export const Indeterminate: Story = {
  args: { indeterminate: true },
  play: async ({ canvas }) => {
    const passing = bar(canvas);
    await expect(passing).not.toHaveAttribute("aria-valuenow");
    await expect(passing.offsetWidth / trackOf(passing).clientWidth).toBeCloseTo(0.4, 2);
    await expect(lookOf(passing).animationName).not.toBe("none");
  },
};

export const IndeterminateWithAText: Story = {
  args: { indeterminate: true, "aria-valuetext": "Counting the files" },
  play: async ({ canvas }) => {
    await expect(bar(canvas)).toHaveAttribute("aria-valuetext", "Counting the files");
  },
};

export const Determinate: Story = {
  args: { indeterminate: false },
  play: async ({ canvas }) => {
    await expect(bar(canvas)).toHaveAttribute("aria-valuenow", "40");
    await expect(lookOf(bar(canvas)).animationName).toBe("none");
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical", h: 160 },
  play: async ({ canvas }) => {
    const filled = bar(canvas).getBoundingClientRect();
    const track = trackOf(bar(canvas)).getBoundingClientRect();
    await expect([track.width, track.height]).toEqual([8, 160]);
    await expect(filled.height).toBe(64);
    await expect(filled.bottom).toBe(track.bottom);
  },
};

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  play: async ({ canvas }) => {
    await expect(trackOf(bar(canvas)).getBoundingClientRect().height).toBe(8);
  },
};

const darkColour = "oklch(0.4 0.12 260)";
const white = "rgb(255, 255, 255)";

export const ContrastingText: Story = {
  args: { color: "yellow", autoContrast: true },
  play: async ({ canvas }) => {
    await expect(lookOf(bar(canvas)).color).not.toBe(white);
  },
};

export const WhiteText: Story = {
  args: { color: darkColour, autoContrast: false },
  play: async ({ canvas }) => {
    await expect(lookOf(bar(canvas)).color).toBe(white);
  },
};

export const EveryShine: Story = {
  ...everyValueOf(meta, "shine"),
  play: everyValueOf(meta, "shine").play,
};

export const EveryAnimated: Story = {
  ...everyValueOf(meta, "animated"),
  play: everyValueOf(meta, "animated").play,
};

export const EveryIndeterminate: Story = {
  ...everyValueOf(meta, "indeterminate"),
  play: everyValueOf(meta, "indeterminate").play,
};

const everyOrientation = everyValueOf(meta, "orientation", { args: { mih: 120 } });
export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };
