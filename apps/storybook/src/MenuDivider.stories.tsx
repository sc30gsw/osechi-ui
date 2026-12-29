import { Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { MenuScene, shownDropdown } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.Divider,
  argTypes: argTypesOf(Menu.Divider),
  render: (args) => (
    <MenuScene menu={{ defaultOpened: true }}>
      <Menu.Item>Rename</Menu.Item>
      <Menu.Divider {...args} />
      <Menu.Item color="red">Delete</Menu.Item>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu.Divider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const BetweenTwoItems: Story = {
  play: async () => {
    await shownDropdown();
    await expect(screen.getByRole("separator").getBoundingClientRect().height).toBe(1);
  },
};
