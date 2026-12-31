import { Button, SemiCircleProgress } from "@osechi/core";
import { createSignal } from "solid-js";
import { expect, userEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: SemiCircleProgress,
  argTypes: argTypesOf(SemiCircleProgress),
  args: { value: 40, label: "40%", "aria-label": "Storage used" },
} satisfies ComponentMeta<typeof SemiCircleProgress>;

export default meta;

type Story = ComponentStory<typeof meta>;

function partOf(
  canvasElement: HTMLElement,
  part: "root" | "svg" | "emptySegment" | "filledSegment",
) {
  const found = canvasElement.querySelector(`.osechi-SemiCircleProgress-${part}`);
  if (found === null) throw new Error(`the story draws no ${part}`);
  return found;
}

const offsetOf = (segment: Element) =>
  Number.parseFloat(getComputedStyle(segment).strokeDashoffset);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("40%")).toBeVisible();
    await expect(offsetOf(partOf(canvasElement, "filledSegment"))).toBe(40);
  },
};

export const Empty: Story = {
  args: { value: 0, label: "0%" },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(partOf(canvasElement, "filledSegment")).strokeOpacity).toBe("0");
  },
};

export const Upright: Story = {
  args: { orientation: "up", fillDirection: "left-to-right", labelPosition: "bottom" },
  play: async ({ canvas, canvasElement }) => {
    const root = partOf(canvasElement, "root").getBoundingClientRect();
    const label = canvas.getByText("40%").getBoundingClientRect();
    await expect(Math.round(root.bottom - label.bottom)).toBe(0);
    await expect(getComputedStyle(partOf(canvasElement, "svg")).transform).toBe(
      "matrix3d(-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1)",
    );
  },
};

export const HangsDown: Story = {
  args: { orientation: "down" },
  play: async ({ canvas, canvasElement }) => {
    const root = partOf(canvasElement, "root").getBoundingClientRect();
    const label = canvas.getByText("40%").getBoundingClientRect();
    await expect(Math.round(label.top - root.top)).toBe(0);
  },
};

export const FillsFromTheRight: Story = {
  args: { fillDirection: "right-to-left" },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(partOf(canvasElement, "svg")).transform).toBe("none");
  },
};

export const CenteredLabel: Story = {
  args: { labelPosition: "center" },
  play: async ({ canvas, canvasElement }) => {
    const root = partOf(canvasElement, "root").getBoundingClientRect();
    const label = canvas.getByText("40%").getBoundingClientRect();
    await expect(label.top + label.height / 2).toBeCloseTo(root.top + root.height / 2, 0);
  },
};

export const SizeAndThickness: Story = {
  args: { size: 280, thickness: 24 },
  play: async ({ canvasElement }) => {
    await expect(partOf(canvasElement, "root").getBoundingClientRect().width).toBe(280);
    const filled = partOf(canvasElement, "filledSegment");
    await expect(filled).toHaveAttribute("stroke-width", "24");
    await expect(filled).toHaveAttribute("r", "116");
  },
};

export const Colors: Story = {
  args: { filledSegmentColor: "rgb(250, 128, 114)", emptySegmentColor: "rgb(128, 128, 0)" },
  play: async ({ canvasElement }) => {
    const strokeOf = (part: "filledSegment" | "emptySegment") =>
      getComputedStyle(partOf(canvasElement, part)).stroke;
    await expect(strokeOf("filledSegment")).toBe("rgb(250, 128, 114)");
    await expect(strokeOf("emptySegment")).toBe("rgb(128, 128, 0)");
  },
};

export const AnimatesAChange: Story = {
  render: (args) => {
    const [value, setValue] = createSignal(20);
    return (
      <>
        <SemiCircleProgress {...args} value={value()} label={`${value()}%`} />
        <Button onClick={() => setValue((now) => (now === 20 ? 80 : 20))}>Change the value</Button>
      </>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      getComputedStyle(partOf(canvasElement, "filledSegment")).transitionDuration,
    ).toContain("0.3s");
    await userEvent.click(canvas.getByRole("button", { name: "Change the value" }));
    await expect(canvas.getByText("80%")).toBeVisible();
    await waitFor(() => expect(offsetOf(partOf(canvasElement, "filledSegment"))).toBe(80));
  },
};

export const ChangesAtOnce: Story = {
  ...AnimatesAChange,
  args: { transitionDuration: 0 },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Change the value" }));
    await expect(offsetOf(partOf(canvasElement, "filledSegment"))).toBe(80);
  },
};

export const NamedForAScreenReader: Story = {
  args: { withAria: true, label: "12 of 30 GB", "aria-valuetext": "12 of 30 GB" },
  play: async ({ canvas }) => {
    const progress = canvas.getByRole("progressbar", { name: "Storage used" });
    await expect(progress).toHaveAttribute("aria-valuenow", "40");
    await expect(progress).toHaveAttribute("aria-valuetext", "12 of 30 GB");
  },
};

export const WithoutAria: Story = {
  args: { withAria: false, "aria-label": undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("progressbar")).toBeNull();
    await expect(canvas.getByText("40%")).toBeVisible();
  },
};

export const EveryOrientation: Story = {
  ...everyValueOf(meta, "orientation"),
  play: everyValueOf(meta, "orientation").play,
};

export const EveryFillDirection: Story = {
  ...everyValueOf(meta, "fillDirection"),
  play: everyValueOf(meta, "fillDirection").play,
};

export const EveryLabelPosition: Story = {
  ...everyValueOf(meta, "labelPosition"),
  play: everyValueOf(meta, "labelPosition").play,
};
