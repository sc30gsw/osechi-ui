import { type FloatingPosition, Menu, Menubar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  aWhile,
  isFocused,
  isShut,
  listOf,
  MenubarScene,
  named as item,
  shownList,
} from "#/menubar-scene.tsx";
import { calledIn, drawnUntil, isVisible } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menubar.Menu,
  argTypes: argTypesOf(Menubar.Menu),
  render: (args) => <MenubarScene menu={args} />,
} satisfies ComponentMeta<typeof Menubar.Menu>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const opened: Pick<Story, "render"> = {
  render: (args) => <MenubarScene bar={{ defaultOpenIndex: 0 }} menu={args} />,
};
const target = () => item("File");
const dropdown = () => listOf("File");
const shownDropdown = () => shownList("File");
const isClosed = () => isShut("File");
const part = (name: "arrow" | "overlay") =>
  document.querySelector<HTMLElement>(`.osechi-Menu-${name}`);

async function pressesTheTarget(): Promise<HTMLElement> {
  await userEvent.click(target());
  return shownDropdown();
}

export const Enabled: Story = {
  args: { disabled: false },
  play: async () => {
    await pressesTheTarget();
  },
};

export const GoesRound: Story = {
  args: { loop: true },
  play: async () => {
    await pressesTheTarget();
    await userEvent.keyboard("{ArrowDown}{End}{ArrowDown}");
    await isFocused("New");
  },
};

export const StopsAtItsEnds: Story = {
  args: { loop: false },
  play: async () => {
    await pressesTheTarget();
    await userEvent.keyboard("{ArrowDown}{End}{ArrowDown}");
    await aWhile();
    await expect(item("Delete")).toHaveFocus();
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

export const FocusesItsDropdown: Story = {
  args: { trapFocus: true, withInitialFocusPlaceholder: true },
  play: async () => {
    const found = await pressesTheTarget();
    await waitFor(() => expect(found).toHaveFocus());
  },
};

export const FocusesItsFirstItem: Story = {
  args: { menuItemTabIndex: 0, trapFocus: true, withInitialFocusPlaceholder: false },
  play: async () => {
    await pressesTheTarget();
    await isFocused("New");
  },
};

export const ClosesOnEscape: Story = {
  args: { closeOnEscape: true },
  play: async () => {
    await pressesTheTarget();
    await userEvent.keyboard("{ArrowDown}{Escape}");
    await isClosed();
    await expect(target()).toHaveFocus();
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

export const ClosesOnAnItem: Story = {
  args: { closeOnItemClick: true },
  play: async () => {
    await pressesTheTarget();
    await userEvent.click(item("New"));
    await isClosed();
  },
};

export const StaysOpenOnAnItem: Story = {
  args: { closeOnItemClick: false },
  play: async () => {
    await pressesTheTarget();
    await userEvent.click(item("New"));
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const ItemsOutOfTheTabOrder: Story = {
  ...opened,
  args: { menuItemTabIndex: -1 },
  play: async () => {
    await shownDropdown();
    await expect(item("New")).toHaveAttribute("tabindex", "-1");
  },
};

export const ItemsWithATabindex: Story = {
  ...opened,
  args: { menuItemTabIndex: 0 },
  play: async () => {
    await shownDropdown();
    await expect(item("New")).toHaveAttribute("tabindex", "0");
  },
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false },
  play: async () => {
    await pressesTheTarget();
    await userEvent.keyboard("{ArrowDown}{Escape}");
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

const theFocusedItemIsGreyAsItsTarget = async () => {
  await pressesTheTarget();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect(item("Open")).toHaveFocus();
  return (
    getComputedStyle(item("Open")).backgroundColor === getComputedStyle(target()).backgroundColor
  );
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: async () => {
    await expect(await theFocusedItemIsGreyAsItsTarget()).toBe(true);
  },
};

export const FilledVariant: Story = {
  args: { variant: "filled" },
  play: async () => {
    await expect(await theFocusedItemIsGreyAsItsTarget()).toBe(false);
  },
};

const wideArrow = {
  arrowSize: 12,
  arrowOffset: 16,
  arrowRadius: 2,
  position: "bottom-start",
  withArrow: true,
} as const satisfies Story["args"];

export const WithAnArrowNearItsCorner: Story = {
  ...opened,
  args: { ...wideArrow, arrowPosition: "side" },
  play: async () => {
    await shownDropdown();
    await expect(part("arrow")?.style.left).toBe("16px");
  },
};

export const WithAnArrowAtTheMiddleOfItsTarget: Story = {
  ...opened,
  args: { ...wideArrow, arrowPosition: "center" },
  play: async () => {
    await shownDropdown();
    await expect(part("arrow")?.style.left).toContain("--arrow-offset");
  },
};

export const WithAnArrowMergedIntoItsCorner: Story = {
  ...opened,
  args: { ...wideArrow, arrowPosition: "merge" },
  play: async () => {
    await expect(getComputedStyle(await shownDropdown()).borderTopLeftRadius).toBe("0px");
  },
};

export const WithoutAnArrow: Story = {
  ...opened,
  args: { withArrow: false },
  play: async () => {
    await shownDropdown();
    await expect(part("arrow")).toBeNull();
  },
};

export const WithAnArrow: Story = {
  ...opened,
  args: { withArrow: true },
  play: async () => {
    await shownDropdown();
    await expect(part("arrow")).toBeVisible();
  },
};

export const WithAnOverlay: Story = {
  ...opened,
  args: { overlayProps: { blur: 2 }, withOverlay: true },
  play: async () => {
    await shownDropdown();
    const overlay = part("overlay");
    await expect(overlay && getComputedStyle(overlay).backdropFilter).toBe("blur(2px)");
  },
};

export const WithoutAnOverlay: Story = {
  ...opened,
  args: { withOverlay: false },
  play: async () => {
    await shownDropdown();
    await expect(part("overlay")).toBeNull();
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
    await calledIn(args.onEnterTransitionEnd);
    await userEvent.click(target());
    await calledIn(args.onExitTransitionEnd);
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
  ...opened,
  args: { clickOutsideCapture: true, clickOutsideEvents: ["mousedown"] },
  play: async ({ canvasElement }) => {
    await shownDropdown();
    pressesWhatStops(canvasElement);
    await isClosed();
  },
};

export const MissesAPressOutsideThatStops: Story = {
  ...opened,
  args: { clickOutsideCapture: false },
  play: async ({ canvasElement }) => {
    await shownDropdown();
    pressesWhatStops(canvasElement);
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

function placedAt(position: FloatingPosition): Story {
  return {
    ...opened,
    tags: ["play-fn"],
    args: {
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
  ...opened,
  args: { onPositionChange: fn(), preventPositionChangeWhenVisible: true },
  play: async ({ args }) => {
    const found = await shownDropdown();
    movesTheTargetTo("20px");
    await aWhile();
    movesTheTargetTo("calc(100vh - 3rem)");
    await aWhile();
    await expect(found).toHaveAttribute("data-position", "bottom-start");
    await expect(args.onPositionChange).not.toHaveBeenCalled();
  },
};

export const ChangesItsSideWhileOpen: Story = {
  ...opened,
  args: { onPositionChange: fn(), preventPositionChangeWhenVisible: false },
  play: async ({ args }) => {
    const found = await shownDropdown();
    movesTheTargetTo("calc(100vh - 3rem)");
    await drawnUntil(() => found.dataset["position"] === "top-start", "the dropdown is not above");
    await expect(args.onPositionChange).toHaveBeenCalledWith("top-start");
  },
};

export const HiddenWhileItsTargetIsOutOfView: Story = {
  ...opened,
  args: { hideDetached: true },
  play: async () => {
    const found = await shownDropdown();
    movesTheTargetTo("-20rem");
    await drawnUntil(() => !isVisible(found), "the dropdown is still visible");
  },
};

export const ShownWhileItsTargetIsOutOfView: Story = {
  ...opened,
  args: { hideDetached: false },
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
  ...opened,
  args: { portalProps: { reuseTargetNode: false }, withinPortal: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shownDropdown())).toBe(false);
  },
};

export const InPlace: Story = {
  ...opened,
  args: { withinPortal: false },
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
  ...opened,
  args: { id: "edit", radius: "sm", shadow: "xl", width: 280, zIndex: 20 },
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

const checkable: Pick<Story, "render"> = {
  render: (args) => (
    <MenubarScene
      bar={{ defaultOpenIndex: 0 }}
      menu={args}
      dropdown={{
        children: (
          <>
            <Menu.Item>Reload</Menu.Item>
            <Menu.CheckboxItem>Show the grid</Menu.CheckboxItem>
            <Menu.CheckboxItem defaultChecked>Show the rulers</Menu.CheckboxItem>
          </>
        ),
      }}
    />
  ),
};

const itemsWithRoom = async () =>
  [...(await shownDropdown()).querySelectorAll("[data-menu-item]")]
    .filter((each) => each.querySelector('[class*="-indicator"]') !== null)
    .map((each) => each.textContent);

export const RoomForAMarkInEveryItem: Story = {
  ...checkable,
  args: { alignItemsLabels: "all" },
  play: async () => {
    await expect(await itemsWithRoom()).toEqual(["Reload", "Show the grid", "Show the rulers"]);
  },
};

export const RoomForAMarkInCheckableItems: Story = {
  ...checkable,
  args: { alignItemsLabels: "with-indicators" },
  play: async () => {
    await expect(await itemsWithRoom()).toEqual(["Show the grid", "Show the rulers"]);
  },
};

export const RoomForAMarkInCheckedItems: Story = {
  ...checkable,
  args: { alignItemsLabels: "none" },
  play: async () => {
    await expect(await itemsWithRoom()).toEqual(["Show the rulers"]);
  },
};

export const WithACheckIconForEveryItem: Story = {
  ...checkable,
  args: { checkIcon: () => <b>✦</b> },
  play: async () => {
    await userEvent.click(screen.getByRole("menuitemcheckbox", { name: "Show the grid" }));
    await waitFor(async () =>
      expect((await shownDropdown()).querySelectorAll("b")).toHaveLength(2),
    );
  },
};
