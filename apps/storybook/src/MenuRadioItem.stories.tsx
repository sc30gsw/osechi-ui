import { Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { aWhile, dropdown, MenuScene, radioItem, shownDropdown } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.RadioItem,
  argTypes: argTypesOf(Menu.RadioItem),
  args: { children: "Large", value: "large" },
  render: (args) => (
    <MenuScene menu={{ defaultOpened: true }}>
      <Menu.RadioGroup defaultValue="small">
        <Menu.RadioItem {...args} />
        <Menu.RadioItem value="small">Small</Menu.RadioItem>
      </Menu.RadioGroup>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu.RadioItem>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const large = () => radioItem("Large");

export const ChosenByAPress: Story = {
  args: { closeMenuOnClick: false, disabled: false },
  play: async () => {
    await shownDropdown();
    await expect(radioItem("Small")).toBeChecked();
    await userEvent.click(large());
    await waitFor(() => expect(large()).toBeChecked());
    await expect(radioItem("Small")).not.toBeChecked();
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const AnswersForItself: Story = {
  args: { onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(large());
    await expect(args.onChange).toHaveBeenCalledWith("large");
    await expect(radioItem("Small")).toBeChecked();
  },
};

export const HeldCheckedByTheApp: Story = {
  args: { checked: true },
  play: async () => {
    await shownDropdown();
    await expect(large()).toBeChecked();
  },
};

export const HeldUncheckedByTheApp: Story = {
  args: { checked: false, onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(large());
    await expect(args.onChange).toHaveBeenCalledWith("large");
    await expect(large()).not.toBeChecked();
  },
};

export const ClosesTheMenu: Story = {
  args: { closeMenuOnClick: true },
  render: (args) => (
    <MenuScene menu={{ defaultOpened: true, keepMounted: true }}>
      <Menu.RadioItem {...args} />
    </MenuScene>
  ),
  play: async () => {
    await shownDropdown();
    await userEvent.click(large());
    await waitFor(() => expect(dropdown()).not.toBeVisible());
  },
};

export const Disabled: Story = {
  args: { disabled: true, onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    large().click();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const WithItsOwnIcon: Story = {
  args: { checked: true, checkIcon: "✦", color: "red", rightSection: "L" },
  play: async () => {
    await shownDropdown();
    await expect(radioItem(/Large/)).toHaveTextContent("✦LargeL");
  },
};
