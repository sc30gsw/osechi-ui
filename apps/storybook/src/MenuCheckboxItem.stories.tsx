import { Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { checkItem, dropdown, MenuScene, shownDropdown } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.CheckboxItem,
  argTypes: argTypesOf(Menu.CheckboxItem),
  args: { children: "Show the grid" },
  render: (args) => (
    <MenuScene menu={{ defaultOpened: true }}>
      <Menu.CheckboxItem {...args} />
      <Menu.CheckboxItem defaultChecked>Show the rulers</Menu.CheckboxItem>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu.CheckboxItem>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const grid = () => checkItem("Show the grid");

export const ChangesOnAPress: Story = {
  args: { defaultChecked: false, onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(grid());
    await waitFor(() => expect(grid()).toBeChecked());
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await expect(dropdown()).toBeVisible();
  },
};

export const CheckedAtFirst: Story = {
  args: { defaultChecked: true },
  play: async () => {
    await shownDropdown();
    await expect(grid()).toBeChecked();
  },
};

export const HeldCheckedByTheApp: Story = {
  args: { checked: true, onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(grid());
    await expect(args.onChange).toHaveBeenCalledWith(false);
    await expect(grid()).toBeChecked();
  },
};

export const ClosesTheMenu: Story = {
  args: { closeMenuOnClick: true },
  play: async () => {
    await shownDropdown();
    await userEvent.click(grid());
    await waitFor(() => expect(dropdown()).toBeNull());
  },
};

export const Disabled: Story = {
  args: { disabled: true, onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    grid().click();
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(grid()).not.toBeChecked();
  },
};

export const WithItsOwnIcon: Story = {
  args: { checked: true, checkIcon: "✦", rightSection: "⌘G" },
  play: async () => {
    await shownDropdown();
    await expect(checkItem(/Show the grid/)).toHaveTextContent("✦Show the grid⌘G");
  },
};

export const Coloured: Story = {
  args: { checked: true, color: "red" },
  play: async () => {
    await shownDropdown();
    const [own, other] = [grid(), checkItem("Show the rulers")].map(
      (it) => getComputedStyle(it).color,
    );
    await expect(own).not.toBe(other);
  },
};
