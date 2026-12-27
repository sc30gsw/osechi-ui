import { Radio, Group, Stack, Text } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Radio.Card,
  argTypes: argTypesOf(Radio.Card),
  args: { p: "md" },
  render: (args) => (
    <Radio.Card {...args}>
      <Group wrap="nowrap">
        <Radio.Indicator />
        <Text>By train</Text>
      </Group>
    </Radio.Card>
  ),
} satisfies ComponentMeta<typeof Radio.Card>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onClick: fn() },
  play: async ({ args, canvas }) => {
    const card = canvas.getByRole("radio", { name: "By train" });
    await userEvent.click(card);
    await expect(args.onClick).toHaveBeenCalledOnce();
    await expect(card).not.toBeChecked();
  },
};

export const HeldByTheApp: Story = {
  args: { checked: true, radius: "xl" },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio"));
    await expect(canvas.getByRole("radio")).toBeChecked();
  },
};

export const WithBorder: Story = {
  args: { withBorder: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("radio")).borderTopStyle).toBe("solid");
  },
};

export const WithoutBorder: Story = {
  args: { withBorder: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("radio")).borderTopStyle).toBe("none");
  },
};

export const Disabled: Story = {
  args: { disabled: true, checked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("radio")).toBeDisabled();
  },
};

export const HeldNotChosenByTheApp: Story = {
  args: { checked: false },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio"));
    await expect(canvas.getByRole("radio")).not.toBeChecked();
  },
};

export const InAGroup: Story = {
  args: { value: "train", name: "way" },
  render: (args) => (
    <Radio.Group label="How to go" name="way" defaultValue="bus">
      <Stack>
        <Radio.Card {...args}>
          <Radio.Indicator /> By train
        </Radio.Card>
        <Radio.Card value="bus" p="md">
          <Radio.Indicator /> By bus
        </Radio.Card>
      </Stack>
    </Radio.Group>
  ),
  play: async ({ canvas }) => {
    const [train, bus] = [
      canvas.getByRole("radio", { name: "By train" }),
      canvas.getByRole("radio", { name: "By bus" }),
    ];
    await userEvent.tab();
    await expect(bus).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(train).toHaveFocus();
    await expect(train).toBeChecked();
    await expect(bus).not.toBeChecked();
  },
};
