import { Button, Indicator, type IndicatorProps, Stack } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const inbox = (props: IndicatorProps) => (
  <Indicator {...props}>
    <Button variant="default">Inbox</Button>
  </Indicator>
);

const meta = {
  component: Indicator,
  argTypes: argTypesOf(Indicator),
  args: { label: 3, inline: true },
  render: inbox,
} satisfies ComponentMeta<typeof Indicator>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("3").getBoundingClientRect().height).toBe(20);
    await expect(canvas.getByRole("button", { name: "Inbox" })).toBeVisible();
  },
};

export const Dot: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    const dot = canvas.getByRole("button", { name: "Inbox" }).previousElementSibling;
    await expect(dot?.getBoundingClientRect().width).toBe(10);
  },
};

const everyPosition = everyValueOf(meta, "position");
export const EveryPosition: Story = { ...everyPosition, play: everyPosition.play };

const everyInline = everyValueOf(meta, "inline");
export const EveryInline: Story = { ...everyInline, play: everyInline.play };

const everyWithBorder = everyValueOf(meta, "withBorder");
export const EveryWithBorder: Story = { ...everyWithBorder, play: everyWithBorder.play };

const everyProcessing = everyValueOf(meta, "processing");
export const EveryProcessing: Story = { ...everyProcessing, play: everyProcessing.play };

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyShowZero = everyValueOf(meta, "showZero", { args: { label: 0 } });
export const EveryShowZero: Story = { ...everyShowZero, play: everyShowZero.play };

export const Square: Story = {
  args: { radius: 4, zIndex: 5 },
  play: async ({ canvas }) => {
    const label = getComputedStyle(canvas.getByText("3"));
    await expect(label.borderTopLeftRadius).toBe("4px");
    await expect(label.zIndex).toBe("5");
  },
};

export const MaxValue: Story = {
  render: (args) => (
    <Stack align="flex-start">
      {inbox({ ...args, label: 99, maxValue: 99 })}
      {inbox({ ...args, label: 100, maxValue: 99 })}
    </Stack>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("99")).toBeVisible();
    await expect(canvas.getByText("99+")).toBeVisible();
  },
};

export const HiddenAtZero: Story = {
  args: { label: 0, showZero: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("0")).toBeNull();
    await expect(canvas.getByRole("button", { name: "Inbox" })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("3")).toBeNull();
  },
};

export const Processing: Story = {
  args: { label: undefined, processing: true, color: "teal" },
  play: async ({ canvas }) => {
    const dot = canvas.getByRole("button", { name: "Inbox" }).previousElementSibling;
    await expect(dot && getComputedStyle(dot, "::before").content).toBe('""');
  },
};

export const Offset: Story = {
  args: { offset: { x: 10, y: 6 } },
  play: async ({ canvas }) => {
    const label = canvas.getByText("3").getBoundingClientRect();
    const button = canvas.getByRole("button", { name: "Inbox" }).getBoundingClientRect();
    await expect(Math.round(button.right - (label.x + label.width / 2))).toBe(10);
    await expect(Math.round(label.y + label.height / 2 - button.y)).toBe(6);
  },
};

export const WithBorder: Story = {
  args: { withBorder: true, color: "red" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("3")).borderTopWidth).toBe("2px");
  },
};

export const Sizes: Story = {
  render: (args) => (
    <Stack align="flex-start">
      {inbox({ ...args, size: 16 })}
      {inbox({ ...args, size: 28 })}
    </Stack>
  ),
  play: async ({ canvas }) => {
    const heights = canvas.getAllByText("3").map((label) => label.getBoundingClientRect().height);
    await expect(heights).toEqual([16, 28]);
  },
};

export const AutoContrast: Story = {
  render: (args) => (
    <Stack align="flex-start">
      {inbox({ ...args, label: "Dark", color: "yellow", autoContrast: true })}
      {inbox({ ...args, label: "White", color: "oklch(0.45 0.15 260)", autoContrast: false })}
    </Stack>
  ),
  play: async ({ canvas }) => {
    const colorOf = (text: string) => getComputedStyle(canvas.getByText(text)).color;
    await expect(colorOf("Dark")).not.toBe(colorOf("White"));
  },
};

export const Unstyled: Story = { args: { unstyled: true } };
