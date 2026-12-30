import { Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { MenuScene, shownDropdown } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.Label,
  argTypes: argTypesOf(Menu.Label),
  args: { children: "File" },
  render: (args) => (
    <MenuScene menu={{ defaultOpened: true }}>
      <Menu.Label {...args} />
      <Menu.Item>Rename</Menu.Item>
      <Menu.Item>Duplicate</Menu.Item>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu.Label>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const AboveItsItems: Story = {
  play: async () => {
    await expect((await shownDropdown()).firstElementChild).toHaveTextContent("File");
  },
};
