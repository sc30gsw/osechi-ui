import { Toolbar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Toolbar.ToggleGroup,
  argTypes: argTypesOf(Toolbar.ToggleGroup),
  args: { type: "single", defaultValue: "left", "aria-label": "Alignment" },
  render: (args) => (
    <Toolbar aria-label="Text formatting">
      <Toolbar.ToggleGroup {...args}>
        <Toolbar.ToggleItem value="left" autoWidth>
          Left
        </Toolbar.ToggleItem>
        <Toolbar.ToggleItem value="right" autoWidth>
          Right
        </Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  ),
} satisfies ComponentMeta<typeof Toolbar.ToggleGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Single: Story = {
  args: { disabled: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    const right = canvas.getByRole("button", { name: "Right" });
    await userEvent.click(right);
    await expect(args.onChange).toHaveBeenLastCalledWith("right");
    await expect(canvas.getByRole("button", { name: "Left" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await userEvent.click(right);
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(right).toHaveAttribute("aria-pressed", "false");
  },
};

export const Multiple: Story = {
  args: { type: "multiple", defaultValue: ["right"], onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Left" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["right", "left"]);
    await userEvent.click(canvas.getByRole("button", { name: "Right" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["left"]);
  },
};

export const Controlled: Story = {
  args: { value: "left", onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Right" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("right");
    await expect(canvas.getByRole("button", { name: "Left", pressed: true })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Left" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Right" })).toBeDisabled();
  },
};

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };
