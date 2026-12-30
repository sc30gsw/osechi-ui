import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.Chevron,
  argTypes: argTypesOf(Combobox.Chevron),
} satisfies ComponentMeta<typeof Combobox.Chevron>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const drawing = (within: HTMLElement) => within.querySelector("svg.osechi-ComboboxChevron-root");

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)).toHaveStyle({ width: "18px" });
  },
};

export const Sized: Story = {
  args: { size: "xl" },
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)).toHaveStyle({ width: "28px" });
  },
};

export const Coloured: Story = {
  args: { color: "blue.6" },
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)).toBeVisible();
  },
};

export const OfAnError: Story = {
  args: { error: true },
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)).toHaveAttribute("data-error");
  },
};
