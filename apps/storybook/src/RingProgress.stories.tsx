import { RingProgress, type RingProgressProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: RingProgress,
  argTypes: argTypesOf(RingProgress),
  args: {
    "aria-label": "Tea in stock",
    label: "65%",
    sections: [
      { "aria-label": "Sencha", color: "green", value: 40 },
      { "aria-label": "Hojicha", color: "orange", value: 25 },
    ],
  },
  render: (args: RingProgressProps) => <RingProgress {...args} />,
} satisfies ComponentMeta<typeof RingProgress>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { withAria: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("progressbar", { name: "Sencha" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
    await expect(canvas.getByText("65%")).toBeVisible();
  },
};

export const AsAPicture: Story = {
  args: { "aria-label": undefined, withAria: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("progressbar")).toBeNull();
    await expect(canvas.getByText("65%")).toBeVisible();
  },
};

export const ThinFromTheRight: Story = {
  args: {
    rootColor: "gray.2",
    roundCaps: false,
    size: 160,
    startAngle: 0,
    thickness: 4,
    transitionDuration: 0,
  },
  play: async ({ canvas, canvasElement }) => {
    const sencha = canvas.getByRole("progressbar", { name: "Sencha" });
    await expect(sencha).toHaveAttribute("stroke-linecap", "butt");
    await expect(sencha).toHaveAttribute("stroke-width", "4");
    await expect(canvasElement.querySelector("svg")?.getBoundingClientRect().width).toBe(160);
  },
};

export const Segments: Story = {
  args: { segments: 20 },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("progressbar", { name: "Tea in stock" })).toHaveAttribute(
      "aria-valuenow",
      "65",
    );
    await expect(canvasElement.querySelectorAll("circle")).toHaveLength(20);
  },
};

export const RoundCaps: Story = {
  args: { roundCaps: true, sectionGap: 12 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("progressbar", { name: "Hojicha" })).toHaveAttribute(
      "stroke-linecap",
      "round",
    );
  },
};
