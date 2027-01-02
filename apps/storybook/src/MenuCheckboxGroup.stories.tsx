import { Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { checkItem, MenuScene, shownDropdown } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.CheckboxGroup,
  argTypes: argTypesOf(Menu.CheckboxGroup),
  args: {},
  render: (args) => (
    <MenuScene menu={{ defaultOpened: true }}>
      <Menu.CheckboxGroup {...args}>
        <Menu.CheckboxItem value="name">Name</Menu.CheckboxItem>
        <Menu.CheckboxItem value="size">Size</Menu.CheckboxItem>
      </Menu.CheckboxGroup>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu.CheckboxGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const HoldsTheCheckedValues: Story = {
  args: { defaultValue: ["size"], onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await expect(checkItem("Size")).toBeChecked();
    await userEvent.click(checkItem("Name"));
    await waitFor(() => expect(checkItem("Name")).toBeChecked());
    await expect(args.onChange).toHaveBeenCalledWith(["size", "name"]);
  },
};

export const HeldByTheApp: Story = {
  args: { value: ["name"], onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(checkItem("Size"));
    await expect(args.onChange).toHaveBeenCalledWith(["name", "size"]);
    await expect(checkItem("Size")).not.toBeChecked();
  },
};
