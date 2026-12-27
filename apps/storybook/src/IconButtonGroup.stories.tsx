import { IconButton, IconButtonGroup } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: IconButtonGroup,
  argTypes: argTypesOf(IconButtonGroup),
  args: { "aria-label": "Actions" },
  render: (args) => (
    <IconButtonGroup {...args}>
      <IconButton variant="default" aria-label="First">
        ★
      </IconButton>
      <IconButton variant="default" aria-label="Second">
        ★
      </IconButton>
    </IconButtonGroup>
  ),
} satisfies ComponentMeta<typeof IconButtonGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Horizontal: Story = {
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Actions" });
    await expect(group).toHaveAttribute("data-orientation", "horizontal");
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Actions" });
    await expect(group).toHaveAttribute("data-orientation", "vertical");
  },
};

export const BorderWidth: Story = {
  args: { borderWidth: 2 },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Actions" });
    await expect(getComputedStyle(group).getPropertyValue("--ai-border-width")).toBe(
      "calc(0.125rem * 1)",
    );
  },
};

export const EveryOrientation: Story = {
  ...everyValueOf(meta, "orientation"),
  play: everyValueOf(meta, "orientation").play,
};
