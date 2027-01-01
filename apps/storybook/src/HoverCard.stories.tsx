import { type FloatingPosition, HoverCard, type HoverCardProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  aWhile,
  dropdown,
  HoverCardScene,
  isClosed,
  opener,
  shownCard,
  target,
} from "#/hover-card-scene.tsx";
import { calledIn, drawnUntil, isVisible } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: HoverCard,
  argTypes: argTypesOf(HoverCard),
  render: (args: HoverCardProps) => <HoverCardScene card={args} />,
} satisfies ComponentMeta<typeof HoverCard>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const part = (name: "arrow" | "overlay") =>
  document.querySelector<HTMLElement>(`.osechi-HoverCard-${name}`);

const link = () => screen.getByRole("link", { name: "See her work" });

async function hoversTheTarget(): Promise<HTMLElement> {
  await userEvent.hover(target());
  return shownCard();
}

async function isFocused(element: () => HTMLElement): Promise<void> {
  await drawnUntil(() => element() === document.activeElement, "the focus is elsewhere");
  await expect(element()).toHaveFocus();
}

function taps(element: HTMLElement): void {
  element.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
  element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  element.dispatchEvent(new MouseEvent("mouseenter"));
  element.click();
}

export const OpensUnderThePointer: Story = {
  args: { disabled: false, initiallyOpened: false, onClose: fn(), onOpen: fn() },
  play: async ({ args }) => {
    await expect(dropdown()).toBeNull();
    await hoversTheTarget();
    await userEvent.unhover(target());
    await isClosed();
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const OpenAtFirst: Story = {
  args: { initiallyOpened: true },
  play: async () => {
    await shownCard();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await userEvent.hover(target());
    await aWhile();
    await expect(dropdown()).toBeNull();
  },
};

export const WaitsToOpenAndToClose: Story = {
  args: { closeDelay: 300, openDelay: 200 },
  play: async () => {
    await userEvent.hover(target());
    await expect(dropdown()).toBeNull();
    await shownCard();
    await userEvent.unhover(target());
    await expect(dropdown()).toBeVisible();
    await isClosed();
  },
};

export const OpensFromTheKeyboard: Story = {
  args: { openDelay: 60_000 },
  play: async () => {
    await userEvent.tab();
    await isFocused(target);
    await shownCard();
    await userEvent.tab();
    await isFocused(link);
    await expect(dropdown()).toBeVisible();
    await userEvent.tab();
    await isClosed();
  },
};

export const IgnoresTheKeyboardFocus: Story = {
  args: { events: { focus: false } },
  play: async () => {
    await userEvent.tab();
    await isFocused(target);
    await aWhile();
    await expect(dropdown()).toBeNull();
  },
};

export const OpensOnATap: Story = {
  args: { events: { touch: true } },
  play: async () => {
    taps(target());
    await shownCard();
    link().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
    await aWhile();
    await expect(dropdown()).toBeVisible();
    document.body.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }),
    );
    await isClosed();
  },
};

export const OpensOnNoTapUnlessAsked: Story = {
  play: async () => {
    taps(target());
    await aWhile();
    await expect(dropdown()).toBeNull();
  },
};

function leavesIntoTheGap(): void {
  const { left, width, bottom } = target().getBoundingClientRect();
  target().dispatchEvent(
    new MouseEvent("mouseleave", { clientX: left + width / 2, clientY: bottom + 20 }),
  );
}

export const WaitsForThePointerOnItsWay: Story = {
  args: { closeDelay: 0, interactive: true, offset: 40, position: "bottom" },
  play: async () => {
    await hoversTheTarget();
    leavesIntoTheGap();
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const ClosesOnTheWayToIt: Story = {
  args: { closeDelay: 0, interactive: false, offset: 40, position: "bottom" },
  play: async () => {
    await hoversTheTarget();
    leavesIntoTheGap();
    await isClosed();
  },
};

export const ClosesOnEscape: Story = {
  args: { closeOnEscape: true, onDismiss: fn() },
  play: async ({ args }) => {
    await hoversTheTarget();
    await userEvent.keyboard("{Escape}");
    await isClosed();
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false },
  play: async () => {
    await hoversTheTarget();
    await userEvent.keyboard("{Escape}");
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const ClosesOnAPressOutside: Story = {
  args: { closeOnClickOutside: true, initiallyOpened: true, onDismiss: fn() },
  play: async ({ args, canvasElement }) => {
    await shownCard();
    await userEvent.click(canvasElement);
    await isClosed();
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};

export const StaysOpenOnAPressOutside: Story = {
  args: { closeOnClickOutside: false, initiallyOpened: true },
  play: async ({ canvasElement }) => {
    await shownCard();
    await userEvent.click(canvasElement);
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

function pressesWhatStops(canvasElement: HTMLElement): void {
  const stops = document.createElement("i");
  stops.addEventListener("pointerdown", (event) => event.stopPropagation());
  canvasElement.append(stops);
  stops.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  stops.remove();
}

export const HearsAPressOutsideThatStops: Story = {
  args: { clickOutsideCapture: true, initiallyOpened: true },
  play: async ({ canvasElement }) => {
    await shownCard();
    pressesWhatStops(canvasElement);
    await isClosed();
  },
};

export const MissesAPressOutsideThatStops: Story = {
  args: { clickOutsideCapture: false, initiallyOpened: true },
  play: async ({ canvasElement }) => {
    await shownCard();
    pressesWhatStops(canvasElement);
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const ADialogOfItsTarget: Story = {
  args: { initiallyOpened: true, role: "dialog", withRoles: true },
  play: async () => {
    await shownCard();
    await expect(screen.getByRole("dialog", { name: opener })).toBeVisible();
    await expect(target()).toHaveAttribute("aria-haspopup", "dialog");
    await expect(target()).toHaveAttribute("aria-expanded", "true");
  },
};

export const DescribesItsTarget: Story = {
  args: { role: "tooltip" },
  play: async () => {
    await hoversTheTarget();
    await drawnUntil(
      () => target().hasAttribute("aria-describedby"),
      "the target has no description",
    );
    await expect(target()).toHaveAccessibleDescription("Designs the calendar See her work");
    await expect(target()).not.toHaveAttribute("aria-haspopup");
  },
};

export const WithoutRoles: Story = {
  args: { initiallyOpened: true, withRoles: false },
  play: async () => {
    await expect(await shownCard()).not.toHaveAttribute("role");
    await expect(target()).not.toHaveAttribute("aria-expanded");
  },
};

export const TrapsFocus: Story = {
  args: { trapFocus: true },
  play: async () => {
    await userEvent.tab();
    await isFocused(link);
    await userEvent.tab();
    await isFocused(link);
  },
};

export const LeavesFocusOnTheTarget: Story = {
  args: { trapFocus: false },
  play: async () => {
    await userEvent.tab();
    await shownCard();
    await aWhile();
    await expect(target()).toHaveFocus();
  },
};

async function closesWithTheFocusInside(): Promise<void> {
  target().focus();
  await hoversTheTarget();
  link().focus();
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await isClosed();
}

export const GivesFocusBack: Story = {
  args: { events: { focus: false }, returnFocus: true },
  play: async () => {
    await closesWithTheFocusInside();
    await isFocused(target);
  },
};

export const GivesNoFocusBack: Story = {
  args: { events: { focus: false }, returnFocus: false },
  play: async () => {
    await closesWithTheFocusInside();
    await aWhile();
    await expect(target()).not.toHaveFocus();
  },
};

export const TellsWhenItHasMoved: Story = {
  args: {
    onEnterTransitionEnd: fn(),
    onExitTransitionEnd: fn(),
    transitionProps: { transition: "pop", duration: 50 },
  },
  play: async ({ args }) => {
    await hoversTheTarget();
    await calledIn(args.onEnterTransitionEnd);
    await userEvent.unhover(target());
    await calledIn(args.onExitTransitionEnd);
  },
};

const wideArrow = {
  arrowSize: 12,
  arrowOffset: 16,
  arrowRadius: 2,
  initiallyOpened: true,
  position: "bottom-start",
  withArrow: true,
} as const satisfies Story["args"];

export const WithAnArrowNearItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "side" },
  play: async () => {
    await shownCard();
    await expect(part("arrow")?.style.left).toBe("16px");
  },
};

export const WithAnArrowAtTheMiddleOfItsTarget: Story = {
  args: { ...wideArrow, arrowPosition: "center" },
  play: async () => {
    await shownCard();
    await expect(part("arrow")?.style.left).toContain("--arrow-offset");
  },
};

export const WithAnArrowMergedIntoItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "merge" },
  play: async () => {
    await expect(getComputedStyle(await shownCard()).borderTopLeftRadius).toBe("0px");
  },
};

export const WithoutAnArrow: Story = {
  args: { initiallyOpened: true, withArrow: false },
  play: async () => {
    await shownCard();
    await expect(part("arrow")).toBeNull();
  },
};

export const WithAnArrow: Story = {
  args: { initiallyOpened: true, withArrow: true },
  play: async () => {
    await shownCard();
    await expect(part("arrow")).toBeVisible();
  },
};

export const WithAnOverlay: Story = {
  args: { initiallyOpened: true, overlayProps: { blur: 2 }, withOverlay: true },
  play: async () => {
    await shownCard();
    const overlay = part("overlay");
    await expect(overlay && getComputedStyle(overlay).backdropFilter).toBe("blur(2px)");
  },
};

export const WithoutAnOverlay: Story = {
  args: { initiallyOpened: true, withOverlay: false },
  play: async () => {
    await shownCard();
    await expect(part("overlay")).toBeNull();
  },
};

export const WithItsOwnLook: Story = {
  args: { initiallyOpened: true, id: "person", radius: "sm", shadow: "xl", width: 280, zIndex: 20 },
  play: async () => {
    const found = await shownCard();
    await expect(target()).toHaveAttribute("id", "person");
    await expect(found).toHaveAttribute("id", "person-dropdown");
    const { borderTopLeftRadius, width, zIndex } = getComputedStyle(found);
    await expect({ borderTopLeftRadius, width, zIndex }).toEqual({
      borderTopLeftRadius: "4px",
      width: "280px",
      zIndex: "20",
    });
  },
};

function placedAt(position: FloatingPosition): Story {
  return {
    tags: ["play-fn"],
    args: { initiallyOpened: true, middlewares: { flip: false, shift: false }, position },
    play: async () => {
      await expect(await shownCard()).toHaveAttribute("data-position", position);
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

export const TwentyPixelsAway: Story = {
  args: {
    initiallyOpened: true,
    middlewares: { flip: false, shift: false },
    offset: 20,
    onPositionChange: fn(),
    position: "right",
  },
  play: async () => {
    const found = await shownCard();
    await expect(found).toHaveAttribute("data-position", "right");
    const gap = () => found.getBoundingClientRect().left - target().getBoundingClientRect().right;
    await drawnUntil(() => Math.round(gap()) === 20, "the dropdown is not 20 pixels away");
  },
};

export const MovedAlongBothAxes: Story = {
  args: {
    initiallyOpened: true,
    middlewares: { flip: false, shift: false },
    offset: { mainAxis: 24, crossAxis: 40 },
    position: "bottom-start",
  },
  play: async () => {
    const found = await shownCard();
    await drawnUntil(() => {
      const panel = found.getBoundingClientRect();
      const { bottom, left } = target().getBoundingClientRect();
      return Math.round(panel.top - bottom) === 24 && Math.round(panel.left - left) === 40;
    }, "the dropdown is not 24 pixels below and 40 pixels along its target");
  },
};

function movesTheTargetTo(top: string): void {
  Object.assign(target().style, { position: "fixed", left: "8rem", top });
  window.dispatchEvent(new Event("resize"));
}

export const KeepsItsSideWhileOpen: Story = {
  args: { initiallyOpened: true, onPositionChange: fn(), preventPositionChangeWhenVisible: true },
  play: async ({ args }) => {
    const found = await shownCard();
    movesTheTargetTo("20px");
    await aWhile();
    movesTheTargetTo("calc(100vh - 3rem)");
    await aWhile();
    await expect(found).toHaveAttribute("data-position", "bottom");
    await expect(args.onPositionChange).not.toHaveBeenCalled();
  },
};

export const ChangesItsSideWhileOpen: Story = {
  args: { initiallyOpened: true, onPositionChange: fn(), preventPositionChangeWhenVisible: false },
  play: async ({ args }) => {
    const found = await shownCard();
    movesTheTargetTo("calc(100vh - 3rem)");
    await drawnUntil(() => found.dataset["position"] === "top", "the dropdown is not above");
    await expect(args.onPositionChange).toHaveBeenCalledWith("top");
  },
};

export const HiddenWhileItsTargetIsOutOfView: Story = {
  args: { initiallyOpened: true, hideDetached: true },
  play: async () => {
    const found = await shownCard();
    movesTheTargetTo("-20rem");
    await drawnUntil(() => !isVisible(found), "the dropdown is still visible");
  },
};

export const ShownWhileItsTargetIsOutOfView: Story = {
  args: { initiallyOpened: true, hideDetached: false },
  play: async () => {
    const found = await shownCard();
    movesTheTargetTo("-20rem");
    await aWhile();
    await expect(found).toBeVisible();
  },
};

export const KeptWhileClosed: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: async () => {
    const found = dropdown();
    await expect(found).not.toBeVisible();
    await expect(found?.style.display).toBe("");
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
  args: { initiallyOpened: true, portalProps: { reuseTargetNode: false }, withinPortal: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shownCard())).toBe(false);
  },
};

export const InPlace: Story = {
  args: { initiallyOpened: true, withinPortal: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shownCard())).toBe(true);
  },
};
