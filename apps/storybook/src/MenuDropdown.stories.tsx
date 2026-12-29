import { Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { MenuScene, opener, shownDropdown } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.Dropdown,
  argTypes: argTypesOf(Menu.Dropdown),
  render: (args) => (
    <MenuScene
      menu={{ defaultOpened: true }}
      dropdown={
        <Menu.Dropdown data-testid="dropdown" {...args}>
          <Menu.Item>Rename</Menu.Item>
          <Menu.Item>Duplicate</Menu.Item>
        </Menu.Dropdown>
      }
    />
  ),
} satisfies ComponentMeta<typeof Menu.Dropdown>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const NamedByItsTarget: Story = {
  play: async () => {
    const found = await shownDropdown();
    await expect(found).toHaveRole("menu");
    await expect(found).toHaveAccessibleName(opener);
  },
};

export const WithItsOwnPadding: Story = {
  args: { p: "xl" },
  play: async () => {
    await expect(getComputedStyle(await shownDropdown()).paddingTop).toBe("32px");
  },
};

export const Narrow: Story = {
  args: { w: 140 },
  play: async () => {
    await expect(getComputedStyle(await shownDropdown()).width).toBe("140px");
  },
};
