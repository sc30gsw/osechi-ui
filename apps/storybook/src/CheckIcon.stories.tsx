import { Button, CheckIcon } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: CheckIcon,
  argTypes: argTypesOf(CheckIcon),
  args: { size: 24 },
} satisfies ComponentMeta<typeof CheckIcon>;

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
      <CheckIcon {...args} /> Save the plan
    </Button>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save the plan" })).toBeVisible();
  },
};

export const AsANamedImage: Story = {
  args: { role: "img", "aria-label": "Done", "aria-hidden": "false" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "Done" })).toBeVisible();
  },
};
