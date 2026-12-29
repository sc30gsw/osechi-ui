import { Chip, Group } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Chip.Group,
  argTypes: argTypesOf(Chip.Group),
  args: { "aria-label": "Drinks", defaultValue: "Tea" },
  render: (args) => (
    <Chip.Group {...args}>
      <Group>
        <Chip value="Tea">Tea</Chip>
        <Chip value="Coffee">Coffee</Chip>
        <Chip value="Water">Water</Chip>
      </Group>
    </Chip.Group>
  ),
} satisfies ComponentMeta<typeof Chip.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("radiogroup", { name: "Drinks" })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("radio", { name: "Coffee" }));
    await expect(args.onChange).toHaveBeenCalledWith("Coffee");
    await expect(canvas.getByRole("radio", { name: "Coffee" })).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Tea" })).not.toBeChecked();
  },
};

export const OfOne: Story = {
  args: { multiple: false, defaultValue: "Water" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("radio", { name: "Water" })).toBeChecked();
  },
};

export const OfSeveral: Story = {
  args: { multiple: true, defaultValue: ["Tea"], onChange: fn() },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("group", { name: "Drinks" })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("checkbox", { name: "Water" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["Tea", "Water"]);
    await userEvent.click(canvas.getByRole("checkbox", { name: "Tea" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["Water"]);
  },
};

export const HeldByTheApp: Story = {
  args: { value: "Coffee", onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Tea" }));
    await expect(args.onChange).toHaveBeenCalledWith("Tea");
    await waitFor(() => expect(canvas.getByRole("radio", { name: "Coffee" })).toBeChecked());
  },
};

export const ByTheArrowKeys: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Tea" }));
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("radio", { name: "Coffee" })).toBeChecked();
  },
};

export const InAForm: Story = {
  args: { name: "drink" },
  render: (args) => (
    <form data-testid="form">
      <Chip.Group {...args}>
        <Chip value="Tea">Tea</Chip>
      </Chip.Group>
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByTestId<HTMLFormElement>("form");
    await expect([...new FormData(form)]).toEqual([["drink", "Tea"]]);
  },
};
