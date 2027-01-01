import { Button, createDrawerCloseGuard, Drawer, type DrawerProps, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { ScrollArea } from "#/modal-scene.tsx";
import { asksBeforeItCloses, GuardedNote } from "#/close-guard-scene.tsx";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { drawerPlays, sticks } from "#/drawer-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening, modalLookStories, modalPlays, opener, overlayOf } from "#/modal-plays.ts";

const meta = {
  component: Drawer,
  argTypes: argTypesOf(Drawer),
  args: { label: "Settings", opened: false },
  render: (args) => {
    const [opened, setOpened] = createSignal(args.opened);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Drawer {...args} opened={opened()} onClose={() => setOpened(false)}>
          <TextInput aria-label="Name" />
        </Drawer>
      </>
    );
  },
} satisfies ComponentMeta<typeof Drawer>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Closed: Story = {};

export const Opened: Story = {
  args: { opened: true },
};

export const OpenedAndClosedByItsCloseButton: Story = {
  args: { withCloseButton: true },
  play: modalPlays.closedByItsCloseButton,
};

export const ClosesOnEscape: Story = {
  args: { closeOnEscape: true },
  play: modalPlays.closesOnEscape,
};

export const AsksAGuardBeforeItCloses: Story = {
  render: (args) => {
    const [opened, setOpened] = createSignal(args.opened);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Drawer {...args} opened={opened()} onClose={() => setOpened(false)}>
          <GuardedNote guard={createDrawerCloseGuard} />
        </Drawer>
      </>
    );
  },
  play: asksBeforeItCloses,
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

export const WithAnOverlay: Story = {
  args: { withOverlay: true },
  play: modalPlays.drawsAnOverlay,
};

export const WithoutAnOverlay: Story = {
  args: { withOverlay: false },
  play: afterOpening(async (dialog) => {
    await expect(overlayOf(dialog)).toBeNull();
  }),
};

export const WithOverlayProps: Story = {
  args: { overlayProps: { "data-given": "overlay" } },
  play: afterOpening(async (dialog) => {
    await expect(overlayOf(dialog)).toHaveAttribute("data-given", "overlay");
  }),
};

export const WithAnOverlayOfItsOwnLook: Story = {
  args: { overlayProps: { color: "rgb(255, 0, 0)", backgroundOpacity: 0.3, blur: 4 } },
  play: afterOpening(async (dialog) => {
    const overlay = overlayOf(dialog);
    await expect(overlay).toHaveClass("osechi-Overlay-root");
    await expect(overlay && getComputedStyle(overlay).backdropFilter).toBe("blur(4px)");
  }),
};

export const WithoutALabel: Story = {
  args: { label: undefined, attributes: { content: { "aria-label": "Settings" } } },
  play: afterOpening(async (dialog) => {
    await expect(within(dialog).queryByRole("heading")).toBeNull();
    await expect(dialog).not.toHaveAttribute("aria-labelledby");
    await expect(within(dialog).getByRole("button", { name: "Close" })).toBeVisible();
  }),
};

export const WithNeitherALabelNorACloseButton: Story = {
  args: {
    label: undefined,
    withCloseButton: false,
    attributes: { content: { "aria-label": "Settings" } },
  },
  play: afterOpening(async (dialog) => {
    await expect(dialog.querySelector("header")).toBeNull();
  }),
};

export const DescribedByItsBody: Story = {
  args: { id: "settings-drawer" },
  play: afterOpening(async (dialog) => {
    await expect(dialog).toHaveAttribute("aria-labelledby", "settings-drawer-title");
    await expect(dialog).toHaveAttribute("aria-describedby", "settings-drawer-body");
  }),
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

export const WithoutACloseButton: Story = {
  args: { withCloseButton: false },
  play: afterOpening(async (dialog) => {
    await expect(within(dialog).queryByRole("button", { name: "Close" })).toBeNull();
  }),
};

export const WithACloseButtonOfItsOwn: Story = {
  args: { closeButtonProps: { "aria-label": "Dismiss settings", size: "lg" } },
  play: afterOpening(async (dialog) => {
    const close = within(dialog).getByRole("button", { name: "Dismiss settings" });
    await expect(close).toHaveAttribute("data-size", "lg");
    await userEvent.click(close);
    await waitFor(() => expect(dialog).not.toBeVisible());
  }),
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

const look = modalLookStories();

export const WithAScaleTransition: Story = {
  ...look.WithAScaleTransition,
  play: look.WithAScaleTransition.play,
};

export const CallsItsTransitionHandlersOnce: Story = {
  ...look.CallsItsTransitionHandlersOnce,
  play: look.CallsItsTransitionHandlersOnce.play,
};

const withAFooter = (props: DrawerProps) => {
  const [opened, setOpened] = createSignal(false);
  return (
    <>
      <Button onClick={() => setOpened(true)}>{opener}</Button>
      <Drawer {...props} opened={opened()} onClose={() => setOpened(false)}>
        <TextInput aria-label="Name" />
        <Drawer.Footer>
          <Button size="sm">Save</Button>
        </Drawer.Footer>
      </Drawer>
    </>
  );
};

export const KeepsItsFooterInView: Story = {
  args: { stickyFooter: true },
  render: withAFooter,
  play: sticks("footer", true),
};

export const ScrollsItsFooterAway: Story = {
  args: { stickyFooter: false },
  render: withAFooter,
  play: sticks("footer", false),
};
