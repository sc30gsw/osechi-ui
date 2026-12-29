import { Group, Kbd } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Kbd,
  argTypes: argTypesOf(Kbd),
  args: { children: "Shift" },
} satisfies ComponentMeta<typeof Kbd>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const key = canvas.getByText("Shift");
    await expect(key.localName).toBe("kbd");
    await expect(getComputedStyle(key).fontSize).toBe("12px");
  },
};

export const Shortcut: Story = {
  render: (args) => (
    <span>
      <Kbd {...args}>⌘</Kbd> + <Kbd {...args}>Page Down</Kbd>
    </span>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <Group>
      <Kbd {...args} size="xs" />
      <Kbd {...args} size="sm" />
      <Kbd {...args} size="md" />
      <Kbd {...args} size="lg" />
      <Kbd {...args} size="xl" />
      <Kbd {...args} size={30} />
    </Group>
  ),
  play: async ({ canvas }) => {
    const heights = canvas
      .getAllByText("Shift")
      .map((key) => Number.parseFloat(getComputedStyle(key).height));
    await expect(heights).toEqual([...heights].sort((one, other) => one - other));
    await expect(new Set(heights).size).toBe(heights.length);
  },
};

export const Unstyled: Story = { args: { unstyled: true } };
