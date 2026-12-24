import { Button, CloseIcon } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: CloseIcon,
  argTypes: argTypesOf(CloseIcon),
  args: { size: "1.5rem" },
} satisfies ComponentMeta<typeof CloseIcon>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const icon = canvasElement.querySelector("svg");
    await expect(icon).toHaveAttribute("aria-hidden", "true");
    await expect(icon?.getBoundingClientRect().width).toBe(24);
  },
};

export const BesideText: Story = {
  args: { size: "1em" },
  render: (args) => (
    <Button variant="outline">
      <CloseIcon {...args} /> Clear all
    </Button>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear all" })).toBeVisible();
  },
};

export const AsANamedImage: Story = {
  args: { role: "img", "aria-label": "Closed", "aria-hidden": "false" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "Closed" })).toBeVisible();
  },
};
