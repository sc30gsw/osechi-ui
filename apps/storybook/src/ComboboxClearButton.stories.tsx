import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.ClearButton,
  argTypes: argTypesOf(Combobox.ClearButton),
  args: { "aria-label": "Clear", "aria-hidden": "false", onClear: fn() },
} satisfies ComponentMeta<typeof Combobox.ClearButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const button = { name: "Clear" };

export const Default: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", button));
    await expect(args.onClear).toHaveBeenCalledOnce();
  },
};

export const Transparent: Story = {
  args: { variant: "transparent" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", button)).toHaveAttribute("data-variant", "transparent");
  },
};

export const Subtle: Story = {
  args: { variant: "subtle" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", button)).toHaveAttribute("data-variant", "subtle");
  },
};

export const Disabled: Story = {
  args: { disabled: true, size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", button)).toBeDisabled();
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", button)).toBeEnabled();
  },
};
