import { Box, Meter, type MeterProps, Stack } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const ofTwentyGigabytes = (value: number) => `${value} of 20 GB`;

/** An amount in a range that is known, such as a disk or a battery. For work on its way to its end, use `Progress`. */
const meta = {
  component: Meter,
  argTypes: argTypesOf(Meter),
  args: { value: 40, label: "Disk", withValue: true },
  render: (args: MeterProps) => (
    <Box maw={360}>
      <Meter {...args} />
    </Box>
  ),
} satisfies ComponentMeta<typeof Meter>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const meter = canvas.getByRole("meter", { name: "Disk" });
    await expect(meter).toHaveAttribute("aria-valuenow", "40");
    await expect(canvas.getByText("40%")).toBeVisible();
  },
};

export const OnlyTheTrack: Story = {
  args: { label: undefined, withValue: false, "aria-label": "Disk" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("meter", { name: "Disk" })).toHaveTextContent("");
  },
};

export const LessIsBetter: Story = {
  args: { low: 50, high: 80, optimum: 0 },
  render: (args: MeterProps) => (
    <Stack maw={360}>
      <Meter {...args} value={30} />
      <Meter {...args} value={65} />
      <Meter {...args} value={92} />
    </Stack>
  ),
  play: async ({ canvas }) => {
    const tones = canvas.getAllByRole("meter").map((meter) => meter.dataset["tone"]);
    await expect(tones).toEqual(["good", "fair", "poor"]);
  },
};

export const MoreIsBetter: Story = {
  args: { label: "Battery", low: 20, high: 50, optimum: 100, value: 12 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("meter", { name: "Battery" })).toHaveAttribute(
      "data-tone",
      "poor",
    );
  },
};

export const ItsOwnRangeAndText: Story = {
  args: { value: 12, min: 0, max: 20, format: ofTwentyGigabytes },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("12 of 20 GB")).toBeVisible();
    await expect(canvas.getByRole("meter", { name: "Disk" })).toHaveAttribute(
      "aria-valuetext",
      "12 of 20 GB",
    );
  },
};

export const FromTwenty: Story = {
  args: { value: 30, min: 20, max: 40, label: "Room, in degrees", format: String },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("meter")).toHaveAttribute("aria-valuemin", "20");
  },
};

export const LargeAndSquare: Story = {
  args: { size: "xl", radius: 0, color: "violet", transitionDuration: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("meter")).toHaveAttribute("data-size", "xl");
  },
};
