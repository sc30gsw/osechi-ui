import { Button, Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { MenuScene, opener, shownDropdown, target } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.Target,
  argTypes: argTypesOf(Menu.Target),
  args: { children: undefined },
  render: (args) => (
    <MenuScene
      target={<Menu.Target {...args}>{args.children ?? <Button>{opener}</Button>}</Menu.Target>}
    >
      <Menu.Item>Rename</Menu.Item>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu.Target>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

async function opensTheMenu(): Promise<void> {
  await expect(target()).toHaveAttribute("aria-haspopup", "menu");
  await expect(target()).not.toHaveAttribute("data-expanded");
  await userEvent.click(target());
  await shownDropdown();
  await expect(target()).toHaveAttribute("data-expanded", "true");
}

export const AnElement: Story = {
  args: { class: "edits" },
  play: async () => {
    await expect(target()).toHaveClass("edits");
    await opensTheMenu();
  },
};

export const AFunctionOfItsProps: Story = {
  args: { children: (props) => <Button {...props}>{opener}</Button> },
  play: opensTheMenu,
};
