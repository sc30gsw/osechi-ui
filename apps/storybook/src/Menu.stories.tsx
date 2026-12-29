import { Menu, type MenuProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { dropdown, item, MenuScene, shownDropdown, target } from "#/menu-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menu,
  argTypes: argTypesOf(Menu),
  render: (args: MenuProps) => (
    <MenuScene menu={args}>
      <Menu.Label>File</Menu.Label>
      <Menu.Item>Rename</Menu.Item>
      <Menu.Item disabled>Move</Menu.Item>
      <Menu.Item>Duplicate</Menu.Item>
      <Menu.Divider />
      <Menu.Item color="red">Delete</Menu.Item>
    </MenuScene>
  ),
} satisfies ComponentMeta<typeof Menu>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const isClosed = () => waitFor(() => expect(dropdown()).toBeNull());
const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));
const part = (name: "arrow" | "overlay") =>
  document.querySelector<HTMLElement>(`.osechi-Menu-${name}`);

async function pressesTheTarget(): Promise<HTMLElement> {
  await userEvent.click(target());
  return shownDropdown();
}

export const OpensAndClosesByItsTarget: Story = {
  args: { disabled: false, onChange: fn(), onClose: fn(), onOpen: fn(), trigger: "click" },
  play: async ({ args }) => {
    await expect(dropdown()).toBeNull();
    await pressesTheTarget();
    await userEvent.click(target());
    await isClosed();
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await userEvent.click(target());
    await aWhile();
    await expect(dropdown()).toBeNull();
  },
};

export const OpensOnHover: Story = {
  args: { closeDelay: 100, openDelay: 50, trigger: "hover" },
  play: async () => {
    await userEvent.hover(target());
    await shownDropdown();
    await userEvent.unhover(target());
    await isClosed();
  },
};

export const APressKeepsItOpen: Story = {
  args: { closeDelay: 50, trigger: "click-hover" },
  play: async () => {
    await userEvent.hover(target());
    await shownDropdown();
    await userEvent.click(target());
    await userEvent.unhover(target());
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const ClosesOnAnItem: Story = {
  args: { closeOnItemClick: true },
  play: async () => {
    await pressesTheTarget();
    await userEvent.click(item("Rename"));
    await isClosed();
  },
};

export const StaysOpenOnAnItem: Story = {
  args: { closeOnItemClick: false },
  play: async () => {
    await pressesTheTarget();
    await userEvent.click(item("Rename"));
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const GoesRound: Story = {
  args: { loop: true },
  play: async () => {
    await pressesTheTarget();
    await userEvent.keyboard("{End}{ArrowDown}");
    await expect(item("Rename")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(item("Duplicate")).toHaveFocus();
  },
};

export const StopsAtItsEnds: Story = {
  args: { loop: false },
  play: async () => {
    await pressesTheTarget();
    await userEvent.keyboard("{End}{ArrowDown}");
    await expect(item("Delete")).toHaveFocus();
  },
};

export const FindsAnItemByItsLetters: Story = {
  play: async () => {
    await pressesTheTarget();
    await userEvent.keyboard("de");
    await expect(item("Delete")).toHaveFocus();
  },
};

export const FocusesItsDropdown: Story = {
  args: { trapFocus: true, withInitialFocusPlaceholder: true },
  play: async () => {
    const found = await pressesTheTarget();
    await waitFor(() => expect(found).toHaveFocus());
  },
};

export const FocusesItsFirstItem: Story = {
  args: { menuItemTabIndex: 0, withInitialFocusPlaceholder: false },
  play: async () => {
    await pressesTheTarget();
    await waitFor(() => expect(item("Rename")).toHaveFocus());
  },
};

export const LeavesFocusOnTheTarget: Story = {
  args: { menuItemTabIndex: -1, trapFocus: false },
  play: async () => {
    await pressesTheTarget();
    await aWhile();
    await expect(target()).toHaveFocus();
  },
};

export const GivesFocusBack: Story = {
  args: { closeOnEscape: true, returnFocus: true },
  play: async () => {
    const found = await pressesTheTarget();
    await waitFor(() => expect(found).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await isClosed();
    await waitFor(() => expect(target()).toHaveFocus());
  },
};

export const GivesNoFocusBack: Story = {
  args: { closeOnEscape: true, returnFocus: false },
  play: async () => {
    const found = await pressesTheTarget();
    await waitFor(() => expect(found).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await isClosed();
    await aWhile();
    await expect(target()).not.toHaveFocus();
  },
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false },
  play: async () => {
    await pressesTheTarget();
    await userEvent.keyboard("{Escape}");
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const ClosesOnAPressOutside: Story = {
  args: { closeOnClickOutside: true, onDismiss: fn() },
  play: async ({ args, canvasElement }) => {
    await pressesTheTarget();
    await userEvent.click(canvasElement);
    await isClosed();
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};

export const StaysOpenOnAPressOutside: Story = {
  args: { closeOnClickOutside: false },
  play: async ({ canvasElement }) => {
    await pressesTheTarget();
    await userEvent.click(canvasElement);
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

const groundOfTheFocusedItem = async () => {
  await pressesTheTarget();
  await userEvent.keyboard("{End}");
  await expect(item("Delete")).toHaveFocus();
  return getComputedStyle(item("Delete"));
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: async () => {
    const { backgroundColor, color } = await groundOfTheFocusedItem();
    await expect(backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    await expect(color).not.toBe("rgb(255, 255, 255)");
  },
};

export const FilledVariant: Story = {
  args: { variant: "filled" },
  play: async () => {
    const { backgroundColor, color } = await groundOfTheFocusedItem();
    await expect(backgroundColor).not.toBe(color);
    await expect(backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
};

export const WithAnArrow: Story = {
  args: { defaultOpened: true, withArrow: true },
  play: async () => {
    await shownDropdown();
    await expect(part("arrow")).toBeVisible();
  },
};

export const WithAnOverlay: Story = {
  args: { defaultOpened: true, withOverlay: true },
  play: async () => {
    await shownDropdown();
    await expect(part("overlay")).toBeVisible();
  },
};

export const HeldOpenByTheApp: Story = {
  args: { opened: true },
  play: async () => {
    await shownDropdown();
    await userEvent.click(target());
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const KeptWhileClosed: Story = {
  args: { keepMounted: true },
  play: async () => {
    await expect(dropdown()).not.toBeVisible();
  },
};

export const WithItsOwnLook: Story = {
  args: { defaultOpened: true, radius: "sm", shadow: "xl", width: 280 },
  play: async () => {
    const { borderTopLeftRadius, width } = getComputedStyle(await shownDropdown());
    await expect({ borderTopLeftRadius, width }).toEqual({
      borderTopLeftRadius: "4px",
      width: "280px",
    });
  },
};
