import { Button, RadioIcon } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: RadioIcon,
  argTypes: argTypesOf(RadioIcon),
  args: { size: 24 },
} satisfies ComponentMeta<typeof RadioIcon>;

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
  args: { size: "0.6em" },
  render: (args) => (
    <Button variant="outline">
      <RadioIcon {...args} /> On the air
    </Button>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "On the air" })).toBeVisible();
  },
};

export const AsANamedImage: Story = {
  args: { role: "img", "aria-label": "Chosen", "aria-hidden": "false" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "Chosen" })).toBeVisible();
  },
};
