import { Drawer } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { drawerPlays, sticks } from "#/drawer-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  dialogAfterOpening,
  entered,
  modalLookStories,
  modalPlays,
  onPage,
} from "#/modal-plays.ts";
import { DrawerScene } from "#/drawer-scene.tsx";
import { ScrollArea } from "#/modal-scene.tsx";

const meta = {
  component: Drawer.Root,
  argTypes: argTypesOf(Drawer.Root),
  args: { opened: false },
  render: (args) => <DrawerScene root={args} />,
} satisfies ComponentMeta<typeof Drawer.Root>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Closed: Story = {
  args: { opened: false },
  play: async () => {
    await expect(onPage().queryByRole("dialog")).toBeNull();
  },
};

export const Opened: Story = {
  args: { opened: true },
  play: async () => {
    const dialog = await onPage().findByRole("dialog", { name: "Settings" });
    await entered(dialog);
    await expect(dialog).toBeVisible();
  },
};

export const TellsTheAppItClosed: Story = {
  args: { onClose: fn() },
  play: async ({ args, canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  },
};

export const ClosesOnEscape: Story = {
  args: { closeOnEscape: true },
  play: modalPlays.closesOnEscape,
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false },
  play: modalPlays.staysOpenOnEscape,
};

export const ClosesOnAPressOutside: Story = {
  args: { closeOnClickOutside: true },
  play: modalPlays.closesOnAPressOutside,
};

export const StaysOpenOnAPressOutside: Story = {
  args: { closeOnClickOutside: false },
  play: modalPlays.staysOpenOnAPressOutside,
};

export const KeepsItsContentWhileClosed: Story = {
  args: { keepMounted: true },
  play: modalPlays.keepsItsContentWhileClosed,
};

export const DropsItsContentWhileClosed: Story = {
  args: { keepMounted: false },
  play: modalPlays.dropsItsContentWhileClosed,
};

export const KeepsItsContentByActivity: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: modalPlays.keepsItsContentByActivity,
};

export const HidesItsKeptContentByDisplayNone: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: modalPlays.hidesItsKeptContentByDisplayNone,
};

export const LetsFocusLeaveWithoutTrapFocus: Story = {
  args: { trapFocus: false },
  play: modalPlays.letsFocusLeave,
};

export const KeepsFocusInsideWithTrapFocus: Story = {
  args: { trapFocus: true },
  play: modalPlays.keepsFocusInside,
};

export const LeavesFocusWhereItIsWithoutReturnFocus: Story = {
  args: { returnFocus: false },
  play: modalPlays.leavesFocusWhereItIs,
};

export const ReturnsFocusToTheOpener: Story = {
  args: { returnFocus: true },
  play: modalPlays.returnsFocusToTheOpener,
};

export const LetsThePageScrollWithoutLockScroll: Story = {
  args: { lockScroll: false },
  play: modalPlays.letsThePageScroll,
};

export const LocksThePageScrollWithLockScroll: Story = {
  args: { lockScroll: true },
  play: modalPlays.locksThePageScroll,
};

export const WithAScrollAreaOfItsOwn: Story = {
  args: { scrollAreaComponent: ScrollArea },
  play: modalPlays.scrollsInItsScrollArea,
};

export const WithinAPortal: Story = {
  args: { withinPortal: true, portalProps: { reuseTargetNode: false } },
  play: modalPlays.rendersInAPortal,
};

export const InPlaceWithoutAPortal: Story = {
  args: { withinPortal: false },
  play: modalPlays.rendersInPlace,
};

export const HiddenFromAWidth: Story = {
  args: { opened: true, hiddenFrom: "xs" },
  play: modalPlays.isHiddenByItsRoot,
};

export const AtTheLeft: Story = {
  args: { position: "left" },
  play: drawerPlays.atTheLeft,
};

export const AtTheRight: Story = {
  args: { position: "right" },
  play: drawerPlays.atTheRight,
};

export const AtTheTop: Story = {
  args: { position: "top" },
  play: drawerPlays.atTheTop,
};

export const AtTheBottom: Story = {
  args: { position: "bottom" },
  play: drawerPlays.atTheBottom,
};

export const ClosesWhenPulledFar: Story = {
  args: { withSwipe: true },
  play: drawerPlays.closesWhenPulledFar,
};

export const StaysWhenPulledWithoutSwipe: Story = {
  args: { withSwipe: false },
  play: drawerPlays.staysWhenPulledWithoutSwipe,
};

export const StaysWhenPulledUnderItsThreshold: Story = {
  args: { swipeThreshold: 0.9 },
  play: drawerPlays.staysWhenPulledUnderItsThreshold,
};

export const ClosesByItsHandle: Story = {
  args: { position: "bottom", withHandle: true },
  play: drawerPlays.closesByItsHandle,
};

export const WithoutAHandle: Story = {
  args: { withHandle: false },
  play: drawerPlays.withoutAHandle,
};

export const WithItsHandleOutside: Story = {
  args: { position: "bottom", withHandle: true, dragHandlePosition: "outside" },
  play: drawerPlays.handleOutside,
};

export const WithItsHandleInside: Story = {
  args: { position: "bottom", withHandle: true, dragHandlePosition: "inside" },
  play: drawerPlays.handleInside,
};

export const MovesBetweenItsSnapPoints: Story = {
  args: {
    position: "bottom",
    withHandle: true,
    dragHandlePosition: "inside",
    snapPoints: [0.5, 1],
    defaultActiveSnapPoint: 0.5,
    onSnapPointChange: fn(),
  },
  play: async ({ args, canvas }) => {
    await drawerPlays.movesBetweenItsSnapPoints({ canvas });
    await expect(args.onSnapPointChange).toHaveBeenCalledWith(1);
  },
};

export const RestsAtTheSnapPointTheAppGives: Story = {
  args: { position: "bottom", snapPoints: ["50%", 1], activeSnapPoint: "50%" },
  play: drawerPlays.restsAtHalf,
};

export const FullScreen: Story = {
  args: { fullScreen: true },
  play: drawerPlays.coversThePage,
};

export const NotFullScreen: Story = {
  args: { fullScreen: false },
  play: drawerPlays.leavesPartOfThePage,
};

export const FullScreenBelowAWidth: Story = {
  args: { fullScreenBelow: 4000 },
  play: drawerPlays.coversThePage,
};

export const WithItsOwnLook: Story = {
  args: { size: "lg", offset: 16, radius: "xl", padding: "lg", shadow: "xl", zIndex: 300 },
  play: drawerPlays.withItsOwnLook,
};

export const FitsItsContent: Story = {
  args: { position: "bottom", size: "auto" },
  play: drawerPlays.fitsItsContent,
};

export const KeepsItsHeaderInView: Story = {
  args: { stickyHeader: true },
  play: sticks("header", true),
};

export const ScrollsItsHeaderAway: Story = {
  args: { stickyHeader: false },
  play: sticks("header", false),
};

export const KeepsItsFooterInView: Story = {
  args: { stickyFooter: true },
  play: sticks("footer", true),
};

export const ScrollsItsFooterAway: Story = {
  args: { stickyFooter: false },
  play: sticks("footer", false),
};

const look = modalLookStories();

export const WithAScaleTransition: Story = {
  ...look.WithAScaleTransition,
  play: look.WithAScaleTransition.play,
};

export const CallsItsTransitionHandlersOnce: Story = {
  ...look.CallsItsTransitionHandlersOnce,
  play: look.CallsItsTransitionHandlersOnce.play,
};
