import { Progress, type ProgressSectionProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Progress.Section,
  argTypes: argTypesOf(Progress.Section),
  args: { value: 40, "aria-label": "Documents" },
  render: (args: ProgressSectionProps) => (
    <Progress.Root size="xl">
      <Progress.Section {...args} data-testid="section" />
    </Progress.Root>
  ),
} satisfies ComponentMeta<typeof Progress.Section>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("progressbar", { name: "Documents" })).toHaveAttribute(
      "aria-valuetext",
      "40%",
    );
  },
};

export const WithAria: Story = {
  args: { withAria: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("section")).toHaveAttribute("role", "progressbar");
  },
};

export const WithoutAria: Story = {
  args: { withAria: false, "aria-label": undefined, children: "Decoration" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("section")).not.toHaveAttribute("role");
    await expect(canvas.queryByRole("progressbar")).toBeNull();
  },
};

export const Color: Story = {
  args: { color: "rgb(192, 38, 38)" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("section")).backgroundColor).toBe(
      "rgb(192, 38, 38)",
    );
  },
};

export const Shine: Story = {
  args: { shine: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("section")).backgroundImage).not.toBe("none");
  },
};

export const WithoutShine: Story = {
  args: { shine: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("section")).backgroundImage).toBe("none");
  },
};

export const Animated: Story = {
  args: { animated: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("section")).animationName).not.toBe("none");
  },
};

export const Still: Story = {
  args: { animated: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("section")).animationName).toBe("none");
  },
};

export const Indeterminate: Story = {
  args: { indeterminate: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("section")).not.toHaveAttribute("aria-valuenow");
    await expect(getComputedStyle(canvas.getByTestId("section")).animationName).not.toBe("none");
  },
};

export const EveryIndeterminate: Story = {
  ...everyValueOf(meta, "indeterminate"),
  play: everyValueOf(meta, "indeterminate").play,
};

export const EveryShine: Story = {
  ...everyValueOf(meta, "shine"),
  play: everyValueOf(meta, "shine").play,
};

export const EveryAnimated: Story = {
  ...everyValueOf(meta, "animated"),
  play: everyValueOf(meta, "animated").play,
};
