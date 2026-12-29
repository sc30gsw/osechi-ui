import { Menu } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { dropdown, item, MenuScene, shownDropdown, target } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu.Item,
  argTypes: argTypesOf(Menu.Item),
  args: { children: "Rename" },
  render: (args) => (
    <MenuScene menu={{ defaultOpened: true }}>
      <Menu.Item {...args} />
      <Menu.Item>Duplicate</Menu.Item>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu.Item>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));

export const ClosesTheMenu: Story = {
  args: { closeMenuOnClick: true, onClick: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(item("Rename"));
    await expect(args.onClick).toHaveBeenCalledOnce();
    await waitFor(() => expect(dropdown()).toBeNull());
    await waitFor(() => expect(target()).toHaveFocus());
  },
};

export const KeepsTheMenuOpen: Story = {
  args: { closeMenuOnClick: false, onClick: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(item("Rename"));
    await aWhile();
    await expect(args.onClick).toHaveBeenCalledOnce();
    await expect(dropdown()).toBeVisible();
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  play: async () => {
    await shownDropdown();
    await expect(item("Rename")).not.toHaveAttribute("aria-disabled");
  },
};

export const Disabled: Story = {
  args: { disabled: true, onClick: fn() },
  play: async ({ args }) => {
    const found = await shownDropdown();
    await expect(item("Rename")).toHaveAttribute("aria-disabled", "true");
    item("Rename").click();
    await expect(args.onClick).not.toHaveBeenCalled();
    found.focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(item("Duplicate")).toHaveFocus();
  },
};

export const WithSections: Story = {
  args: { leftSection: "✎", rightSection: "⌘R" },
  play: async () => {
    await shownDropdown();
    await expect(item(/Rename/)).toHaveTextContent("✎Rename⌘R");
  },
};

export const WithADescription: Story = {
  args: { description: "Change the name only" },
  play: async () => {
    await shownDropdown();
    await expect(item(/Rename/)).toHaveTextContent("Change the name only");
  },
};

export const Coloured: Story = {
  args: { color: "red", children: "Delete" },
  play: async () => {
    await shownDropdown();
    const [own, other] = [item("Delete"), item("Duplicate")].map(
      (it) => getComputedStyle(it).color,
    );
    await expect(own).not.toBe(other);
  },
};

export const ALink: Story = {
  render: () => (
    <MenuScene menu={{ defaultOpened: true }}>
      <Menu.Item component="a" href="#docs">
        Read the docs
      </Menu.Item>
    </MenuScene>
  ),
  play: async () => {
    await shownDropdown();
    await expect(item("Read the docs")).toHaveAttribute("href", "#docs");
  },
};
