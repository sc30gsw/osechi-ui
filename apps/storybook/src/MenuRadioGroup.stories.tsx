import { Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { MenuScene, radioItem, shownDropdown } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.RadioGroup,
  argTypes: argTypesOf(Menu.RadioGroup),
  args: {},
  render: (args) => (
    <MenuScene menu={{ defaultOpened: true }}>
      <Menu.RadioGroup {...args}>
        <Menu.RadioItem value="small">Small</Menu.RadioItem>
        <Menu.RadioItem value="large">Large</Menu.RadioItem>
      </Menu.RadioGroup>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu.RadioGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const HoldsTheChosenValue: Story = {
  args: { defaultValue: "small", onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await expect(radioItem("Small")).toBeChecked();
    await userEvent.click(radioItem("Large"));
    await waitFor(() => expect(radioItem("Large")).toBeChecked());
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("large");
  },
};

export const HeldByTheApp: Story = {
  args: { value: "small", onChange: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(radioItem("Large"));
    await expect(args.onChange).toHaveBeenCalledWith("large");
    await expect(radioItem("Small")).toBeChecked();
  },
};
