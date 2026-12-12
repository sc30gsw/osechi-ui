import { InputPlaceholder } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: InputPlaceholder,
  argTypes: argTypesOf(InputPlaceholder),
  args: { children: "Pick one" },
} satisfies ComponentMeta<typeof InputPlaceholder>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Pick one").tagName).toBe("SPAN");
  },
};

export const WithError: Story = {
  args: { error: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Pick one")).toHaveAttribute("data-error");
  },
};

export const WithoutError: Story = {
  args: { error: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Pick one")).not.toHaveAttribute("data-error");
  },
};
