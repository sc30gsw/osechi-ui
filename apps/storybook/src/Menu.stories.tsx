import { type FloatingPosition, Menu, type MenuProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { dropdown, item, MenuScene, shownDropdown, target } from "#/menu-scene.tsx";
import { drawnUntil, isVisible } from "#/popover-plays.ts";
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

export const TabSkipsItsItems: Story = {
  args: { defaultOpened: true, menuItemTabIndex: -1 },
  play: async () => {
    await shownDropdown();
    await expect(item("Rename")).toHaveAttribute("tabindex", "-1");
  },
};

export const TabGoesThroughItsItems: Story = {
  args: { defaultOpened: true, menuItemTabIndex: 0 },
  play: async () => {
    await shownDropdown();
    await expect(item("Rename")).toHaveAttribute("tabindex", "0");
  },
};

export const LeavesFocusOnTheTarget: Story = {
  args: { trapFocus: false },
  play: async () => {
    await pressesTheTarget();
    await aWhile();
    await expect(target()).toHaveFocus();
  },
};

async function picksByTheKeyboard(): Promise<void> {
  const found = await pressesTheTarget();
  await waitFor(() => expect(found).toHaveFocus());
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await isClosed();
}

export const GivesFocusBack: Story = {
  args: { closeOnEscape: true, returnFocus: true },
  play: async () => {
    await picksByTheKeyboard();
    await waitFor(() => expect(target()).toHaveFocus());
    await pressesTheTarget();
    await userEvent.keyboard("{Escape}");
    await isClosed();
  },
};

export const GivesNoFocusBack: Story = {
  args: { returnFocus: false },
  play: async () => {
    await picksByTheKeyboard();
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

const theFocusedItemHasTheAccent = async () => {
  await pressesTheTarget();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect(item("Duplicate")).toHaveFocus();
  return (
    getComputedStyle(item("Duplicate")).backgroundColor ===
    getComputedStyle(target()).backgroundColor
  );
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: async () => {
    await expect(await theFocusedItemHasTheAccent()).toBe(false);
  },
};

export const FilledVariant: Story = {
  args: { variant: "filled" },
  play: async () => {
    await expect(await theFocusedItemHasTheAccent()).toBe(true);
  },
};

const wideArrow = {
  arrowSize: 12,
  arrowOffset: 16,
  arrowRadius: 2,
  defaultOpened: true,
  position: "bottom-start",
  withArrow: true,
} as const satisfies Story["args"];

export const WithAnArrowNearItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "side" },
  play: async () => {
    await shownDropdown();
    await expect(part("arrow")?.style.left).toBe("16px");
  },
};

export const WithAnArrowAtTheMiddleOfItsTarget: Story = {
  args: { ...wideArrow, arrowPosition: "center" },
  play: async () => {
    await shownDropdown();
    await expect(part("arrow")?.style.left).toContain("--arrow-offset");
  },
};

export const WithAnArrowMergedIntoItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "merge" },
  play: async () => {
    await expect(getComputedStyle(await shownDropdown()).borderTopLeftRadius).toBe("0px");
  },
};

export const WithoutAnArrow: Story = {
  args: { defaultOpened: true, withArrow: false },
  play: async () => {
    await shownDropdown();
    await expect(part("arrow")).toBeNull();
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
  args: { defaultOpened: true, overlayProps: { blur: 2 }, withOverlay: true },
  play: async () => {
    await shownDropdown();
    const overlay = part("overlay");
    await expect(overlay && getComputedStyle(overlay).backdropFilter).toBe("blur(2px)");
  },
};

export const WithoutAnOverlay: Story = {
  args: { defaultOpened: true, withOverlay: false },
  play: async () => {
    await shownDropdown();
    await expect(part("overlay")).toBeNull();
  },
};

export const ClosedAtFirst: Story = {
  args: { defaultOpened: false },
  play: async () => {
    await expect(target()).toHaveAttribute("aria-expanded", "false");
    await expect(dropdown()).toBeNull();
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

export const HeldClosedByTheApp: Story = {
  args: { opened: false },
  play: async () => {
    await userEvent.click(target());
    await aWhile();
    await expect(dropdown()).toBeNull();
  },
};

export const TellsWhenItHasMoved: Story = {
  args: {
    onEnterTransitionEnd: fn(),
    onExitTransitionEnd: fn(),
    transitionProps: { transition: "pop", duration: 50 },
  },
  play: async ({ args }) => {
    await pressesTheTarget();
    await waitFor(() => expect(args.onEnterTransitionEnd).toHaveBeenCalledOnce());
    await userEvent.click(target());
    await waitFor(() => expect(args.onExitTransitionEnd).toHaveBeenCalledOnce());
  },
};

function pressesWhatStops(canvasElement: HTMLElement): void {
  const stops = document.createElement("i");
  stops.addEventListener("mousedown", (event) => event.stopPropagation());
  canvasElement.append(stops);
  stops.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  stops.remove();
}

export const HearsAPressOutsideThatStops: Story = {
  args: { clickOutsideCapture: true, clickOutsideEvents: ["mousedown"], defaultOpened: true },
  play: async ({ canvasElement }) => {
    await shownDropdown();
    pressesWhatStops(canvasElement);
    await isClosed();
  },
};

export const MissesAPressOutsideThatStops: Story = {
  args: { clickOutsideCapture: false, defaultOpened: true },
  play: async ({ canvasElement }) => {
    await shownDropdown();
    pressesWhatStops(canvasElement);
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

function placedAt(position: FloatingPosition): Story {
  return {
    tags: ["play-fn"],
    args: {
      defaultOpened: true,
      middlewares: { flip: false, shift: false },
      offset: 20,
      position,
    },
    play: async () => {
      await expect(await shownDropdown()).toHaveAttribute("data-position", position);
    },
  };
}

export const AtTop: Story = { ...placedAt("top"), play: placedAt("top").play };
export const AtTopStart: Story = { ...placedAt("top-start"), play: placedAt("top-start").play };
export const AtTopEnd: Story = { ...placedAt("top-end"), play: placedAt("top-end").play };
export const AtRight: Story = { ...placedAt("right"), play: placedAt("right").play };
export const AtRightStart: Story = {
  ...placedAt("right-start"),
  play: placedAt("right-start").play,
};
export const AtRightEnd: Story = { ...placedAt("right-end"), play: placedAt("right-end").play };
export const AtBottom: Story = { ...placedAt("bottom"), play: placedAt("bottom").play };
export const AtBottomStart: Story = {
  ...placedAt("bottom-start"),
  play: placedAt("bottom-start").play,
};
export const AtBottomEnd: Story = { ...placedAt("bottom-end"), play: placedAt("bottom-end").play };
export const AtLeft: Story = { ...placedAt("left"), play: placedAt("left").play };
export const AtLeftStart: Story = { ...placedAt("left-start"), play: placedAt("left-start").play };
export const AtLeftEnd: Story = { ...placedAt("left-end"), play: placedAt("left-end").play };

function movesTheTargetTo(top: string): void {
  Object.assign(target().style, { position: "fixed", left: "8rem", top });
  window.dispatchEvent(new Event("resize"));
}

export const KeepsItsSideWhileOpen: Story = {
  args: { defaultOpened: true, onPositionChange: fn(), preventPositionChangeWhenVisible: true },
  play: async ({ args }) => {
    const found = await shownDropdown();
    movesTheTargetTo("20px");
    await aWhile();
    movesTheTargetTo("calc(100vh - 3rem)");
    await aWhile();
    await expect(found).toHaveAttribute("data-position", "bottom");
    await expect(args.onPositionChange).not.toHaveBeenCalled();
  },
};

export const ChangesItsSideWhileOpen: Story = {
  args: { defaultOpened: true, onPositionChange: fn(), preventPositionChangeWhenVisible: false },
  play: async ({ args }) => {
    const found = await shownDropdown();
    movesTheTargetTo("calc(100vh - 3rem)");
    await drawnUntil(() => found.dataset["position"] === "top", "the dropdown is not above");
    await expect(args.onPositionChange).toHaveBeenCalledWith("top");
  },
};

export const HiddenWhileItsTargetIsOutOfView: Story = {
  args: { defaultOpened: true, hideDetached: true },
  play: async () => {
    const found = await shownDropdown();
    movesTheTargetTo("-20rem");
    await drawnUntil(() => !isVisible(found), "the dropdown is still visible");
  },
};

export const ShownWhileItsTargetIsOutOfView: Story = {
  args: { defaultOpened: true, hideDetached: false },
  play: async () => {
    const found = await shownDropdown();
    movesTheTargetTo("-20rem");
    await aWhile();
    await expect(found).toBeVisible();
  },
};

export const KeptWhileClosed: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: async () => {
    await expect(dropdown()).not.toBeVisible();
    await expect(dropdown()?.style.display).toBe("");
  },
};

export const KeptWhileClosedByItsStyle: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: async () => {
    await expect(dropdown()?.style.display).toBe("none");
  },
};

export const LeavesThePageWhileClosed: Story = {
  args: { keepMounted: false },
  play: async () => {
    await expect(dropdown()).toBeNull();
  },
};

export const InAPortal: Story = {
  args: { defaultOpened: true, portalProps: { reuseTargetNode: false }, withinPortal: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shownDropdown())).toBe(false);
  },
};

export const InPlace: Story = {
  args: { defaultOpened: true, withinPortal: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shownDropdown())).toBe(true);
  },
};

export const SaysWhetherItIsOpen: Story = {
  args: { withRoles: true },
  play: async () => {
    await expect(target()).toHaveAttribute("aria-expanded", "false");
  },
};

export const WithoutRoles: Story = {
  args: { withRoles: false },
  play: async () => {
    await expect(target()).not.toHaveAttribute("aria-expanded");
  },
};

export const WithItsOwnLook: Story = {
  args: { defaultOpened: true, id: "edit", radius: "sm", shadow: "xl", width: 280, zIndex: 20 },
  play: async () => {
    const { borderTopLeftRadius, width, zIndex } = getComputedStyle(await shownDropdown());
    await expect(target()).toHaveAttribute("id", "edit");
    await expect({ borderTopLeftRadius, width, zIndex }).toEqual({
      borderTopLeftRadius: "4px",
      width: "280px",
      zIndex: "20",
    });
  },
};

const alignedBy = (alignItemsLabels: "all" | "with-indicators" | "none", rooms: number): Story => ({
  args: { alignItemsLabels, defaultOpened: true },
  render: (args) => (
    <MenuScene menu={args}>
      <Menu.Item>Reload</Menu.Item>
      <Menu.CheckboxItem>Show the grid</Menu.CheckboxItem>
      <Menu.CheckboxItem defaultChecked>Show the rulers</Menu.CheckboxItem>
    </MenuScene>
  ),
  play: async () => {
    const found = await shownDropdown();
    const roomClasses = [Menu.Item, Menu.CheckboxItem].map(
      ({ classes }) => `.${classes.indicator}`,
    );
    await expect(found.querySelectorAll(roomClasses.join())).toHaveLength(rooms);
  },
});

const aligned = {
  everyItem: alignedBy("all", 3),
  itemsWithAMark: alignedBy("with-indicators", 2),
  checkedItems: alignedBy("none", 1),
};

export const RoomForAMarkInEveryItem: Story = {
  ...aligned.everyItem,
  play: aligned.everyItem.play,
};

export const RoomForAMarkInCheckableItems: Story = {
  ...aligned.itemsWithAMark,
  play: aligned.itemsWithAMark.play,
};

export const RoomForAMarkInCheckedItems: Story = {
  ...aligned.checkedItems,
  play: aligned.checkedItems.play,
};

export const WithACheckIconForEveryItem: Story = {
  args: { checkIcon: () => <b>✦</b>, defaultOpened: true },
  render: (args) => (
    <MenuScene menu={args}>
      <Menu.CheckboxItem defaultChecked>Show the grid</Menu.CheckboxItem>
      <Menu.CheckboxItem defaultChecked>Show the rulers</Menu.CheckboxItem>
    </MenuScene>
  ),
  play: async () => {
    const found = await shownDropdown();
    await expect(found.querySelectorAll("b")).toHaveLength(2);
  },
};
