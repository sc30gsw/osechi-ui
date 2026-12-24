import { Checkbox, Stack } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Checkbox.Group,
  argTypes: argTypesOf(Checkbox.Group),
  args: { label: "Cities to visit", defaultValue: ["Osaka"] },
  render: (args) => (
    <Checkbox.Group {...args}>
      <Stack>
        <Checkbox label="Tokyo" value="Tokyo" />
        <Checkbox label="Osaka" value="Osaka" />
        <Checkbox label="Kyoto" value="Kyoto" />
      </Stack>
    </Checkbox.Group>
  ),
} satisfies ComponentMeta<typeof Checkbox.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("group", { name: "Cities to visit" })).toBeVisible();
    await userEvent.click(canvas.getByRole("checkbox", { name: "Tokyo" }));
    await expect(args.onChange).toHaveBeenCalledWith(["Osaka", "Tokyo"]);
    await expect(canvas.getByRole("checkbox", { name: "Tokyo" })).toBeChecked();
  },
};

export const HeldByTheApp: Story = {
  args: { value: ["Kyoto"] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox", { name: "Kyoto" })).toBeChecked();
    await expect(canvas.getByRole("checkbox", { name: "Osaka" })).not.toBeChecked();
  },
};

export const TwoAtMost: Story = {
  args: { maxSelectedValues: 2 },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Tokyo" }));
    await expect(canvas.getByRole("checkbox", { name: "Kyoto" })).toBeDisabled();
    await expect(canvas.getByRole("checkbox", { name: "Osaka" })).toBeEnabled();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    for (const box of canvas.getAllByRole("checkbox")) await expect(box).toBeDisabled();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Tokyo" }));
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const WithMessages: Story = {
  args: { description: "In the order you choose them", error: "Choose one more" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group")).toHaveAccessibleDescription(
      "Choose one more In the order you choose them",
    );
  },
};

export const WithSuccess: Story = {
  args: { success: "A fine trip", withAsterisk: true, size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A fine trip")).toBeVisible();
  },
};

export const InAForm: Story = {
  args: {
    name: "cities",
    defaultValue: ["Osaka", "Kyoto"],
    hiddenInputValuesSeparator: "|",
    hiddenInputProps: { title: "The hidden input" },
    wrapperProps: { title: "The root" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle("The hidden input")).toHaveValue("Osaka|Kyoto");
    await expect(canvas.getByTitle("The root")).toBeVisible();
  },
};
