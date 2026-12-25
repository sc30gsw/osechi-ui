import { List, type ListItemProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: List.Item,
  argTypes: argTypesOf(List.Item),
  args: { children: "Water the seeds" },
  render: (args: ListItemProps) => (
    <List>
      <List.Item>Fill the tray with soil</List.Item>
      <List.Item {...args} data-testid="item" />
      <List.Item>Wait for the first leaves</List.Item>
    </List>
  ),
} satisfies ComponentMeta<typeof List.Item>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const item = canvas.getByTestId("item");
    await expect(item.localName).toBe("li");
    await expect(getComputedStyle(item).listStyleType).toBe("disc");
  },
};

export const Icon: Story = {
  args: { icon: "→" },
  play: async ({ canvas }) => {
    const item = canvas.getByTestId("item");
    await expect(item).toHaveTextContent("→Water the seeds");
    await expect(getComputedStyle(item).listStyleType).toBe("none");
  },
};

export const Value: Story = {
  render: () => (
    <List type="ordered">
      <List.Item>Fill the tray with soil</List.Item>
      <List.Item value={10} data-testid="item">
        Water the seeds
      </List.Item>
      <List.Item>Wait for the first leaves</List.Item>
    </List>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("item")).toHaveAttribute("value", "10");
  },
};
