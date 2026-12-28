import { Checkbox, Group, Stack, Text } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Checkbox.Card,
  argTypes: argTypesOf(Checkbox.Card),
  args: { p: "md" },
  render: (args) => (
    <Checkbox.Card {...args}>
      <Group wrap="nowrap">
        <Checkbox.Indicator />
        <Text>Breakfast in the room</Text>
      </Group>
    </Checkbox.Card>
  ),
} satisfies ComponentMeta<typeof Checkbox.Card>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    const card = canvas.getByRole("checkbox", { name: "Breakfast in the room" });
    await userEvent.click(card);
    await expect(args.onChange).toHaveBeenCalledWith(true);
    await expect(card).toBeChecked();
  },
};

export const HeldByTheApp: Story = {
  args: { checked: true },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox"));
    await expect(canvas.getByRole("checkbox")).toBeChecked();
  },
};

export const HeldUncheckedByTheApp: Story = {
  args: { checked: false },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox"));
    await expect(canvas.getByRole("checkbox")).not.toBeChecked();
  },
};

export const WithEverySwitchOff: Story = {
  args: { defaultChecked: false, indeterminate: false },
  play: async ({ canvas }) => {
    const card = canvas.getByRole("checkbox");
    await expect(card).not.toBePartiallyChecked();
    await expect(card).not.toBeChecked();
  },
};

export const CheckedFirst: Story = {
  args: { defaultChecked: true, radius: "xl" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBeChecked();
  },
};

export const PartlyChecked: Story = {
  args: { indeterminate: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBePartiallyChecked();
  },
};

export const WithBorder: Story = {
  args: { withBorder: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("checkbox")).borderTopStyle).toBe("solid");
  },
};

export const WithoutBorder: Story = {
  args: { withBorder: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("checkbox")).borderTopStyle).toBe("none");
  },
};

export const Disabled: Story = {
  args: { disabled: true, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBeDisabled();
  },
};

export const InAGroup: Story = {
  args: { value: "breakfast" },
  render: (args) => (
    <Checkbox.Group label="Extras" defaultValue={["bus"]}>
      <Stack>
        <Checkbox.Card {...args}>
          <Checkbox.Indicator /> Breakfast
        </Checkbox.Card>
        <Checkbox.Card value="bus" p="md">
          <Checkbox.Indicator /> Airport bus
        </Checkbox.Card>
      </Stack>
    </Checkbox.Group>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Breakfast" }));
    await expect(canvas.getByRole("checkbox", { name: "Breakfast" })).toBeChecked();
    await expect(canvas.getByRole("checkbox", { name: "Airport bus" })).toBeChecked();
  },
};
