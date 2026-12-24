import { Progress, type ProgressRootProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Progress.Root,
  argTypes: argTypesOf(Progress.Root),
  args: { size: "xl" },
  render: (args: ProgressRootProps) => (
    <Progress.Root {...args} data-testid="track">
      <Progress.Section value={35} aria-label="Documents">
        <Progress.Label>Documents</Progress.Label>
      </Progress.Section>
      <Progress.Section value={25} color="yellow" aria-label="Photos">
        <Progress.Label>Photos</Progress.Label>
      </Progress.Section>
    </Progress.Root>
  ),
} satisfies ComponentMeta<typeof Progress.Root>;

export default meta;

type Story = ComponentStory<typeof meta>;

const darkColour = "oklch(0.4 0.12 260)";
const white = "rgb(255, 255, 255)";

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const track = canvas.getByTestId("track").getBoundingClientRect();
    const documents = canvas.getByRole("progressbar", { name: "Documents" });
    const photos = canvas.getByRole("progressbar", { name: "Photos" });
    await expect(track.height).toBe(16);
    await expect(documents.getBoundingClientRect().left).toBe(track.left);
    await expect(photos.getBoundingClientRect().left).toBeCloseTo(
      documents.getBoundingClientRect().right,
      1,
    );
  },
};

export const RadiusAndDuration: Story = {
  args: { radius: "xs", transitionDuration: 1000 },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("track")).borderTopLeftRadius).toBe("2px");
    await expect(
      getComputedStyle(canvas.getByRole("progressbar", { name: "Photos" })).transitionDuration,
    ).toBe("1s");
  },
};

export const ContrastingText: Story = {
  args: { autoContrast: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("Photos")).color).not.toBe(white);
  },
};

export const WhiteText: Story = {
  args: { autoContrast: false },
  render: (args) => (
    <Progress.Root {...args}>
      <Progress.Section value={60} color={darkColour} aria-label="Photos">
        <Progress.Label>Photos</Progress.Label>
      </Progress.Section>
    </Progress.Root>
  ),
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("Photos")).color).toBe(white);
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical", h: 240 },
  play: async ({ canvas }) => {
    const track = canvas.getByTestId("track").getBoundingClientRect();
    const documents = canvas
      .getByRole("progressbar", { name: "Documents" })
      .getBoundingClientRect();
    await expect([track.width, track.height]).toEqual([16, 240]);
    await expect(documents.bottom).toBe(track.bottom);
    await expect(getComputedStyle(canvas.getByText("Photos")).writingMode).toBe("vertical-rl");
  },
};

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("Photos")).writingMode).toBe("horizontal-tb");
  },
};

const everyOrientation = everyValueOf(meta, "orientation", { args: { mih: 200 } });
export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };
