import { Modal, type ModalRootProps } from "@osechi/core";
import { Repeat } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  dialogAfterOpening,
  entered,
  modalLookStories,
  modalPlays,
  onPage,
  scrolls,
} from "#/modal-plays.ts";
import { ModalScene, ScrollArea } from "#/modal-scene.tsx";

const meta = {
  component: Modal.Root,
  argTypes: argTypesOf(Modal.Root),
  args: { opened: false },
  render: (args) => <ModalScene root={args} />,
} satisfies ComponentMeta<typeof Modal.Root>;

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

export const DrawsItsBackdropWhenItsStackIdNamesNoStack: Story = {
  args: { stackId: "settings" },
  play: modalPlays.drawsAnOverlay,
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

const look = modalLookStories();

export const Centered: Story = { ...look.Centered, play: look.Centered.play };

export const BelowTheTop: Story = { ...look.BelowTheTop, play: look.BelowTheTop.play };

export const FullScreen: Story = { ...look.FullScreen, play: look.FullScreen.play };

export const FullScreenBelowAWidth: Story = {
  ...look.FullScreenBelowAWidth,
  play: look.FullScreenBelowAWidth.play,
};

export const NotFullScreen: Story = { ...look.NotFullScreen, play: look.NotFullScreen.play };

export const WithItsOwnLook: Story = { ...look.WithItsOwnLook, play: look.WithItsOwnLook.play };

export const SizedToItsContent: Story = {
  ...look.SizedToItsContent,
  play: look.SizedToItsContent.play,
};

export const WithAScaleTransition: Story = {
  ...look.WithAScaleTransition,
  play: look.WithAScaleTransition.play,
};

export const CallsItsTransitionHandlersOnce: Story = {
  ...look.CallsItsTransitionHandlersOnce,
  play: look.CallsItsTransitionHandlersOnce.play,
};

const withALongBody = (props: Partial<ModalRootProps>) => (
  <ModalScene
    root={props}
    body={{
      get children() {
        return <Repeat count={40}>{(index) => <p>Line {index + 1}</p>}</Repeat>;
      },
    }}
  />
);

export const KeepsItsHeaderInView: Story = {
  args: { stickyHeader: true },
  render: withALongBody,
  play: scrolls("header", true),
};

export const ScrollsItsHeaderAway: Story = {
  args: { stickyHeader: false },
  render: withALongBody,
  play: scrolls("header", false),
};

export const KeepsItsFooterInView: Story = {
  args: { stickyFooter: true },
  render: withALongBody,
  play: scrolls("footer", true),
};

export const ScrollsItsFooterAway: Story = {
  args: { stickyFooter: false },
  render: withALongBody,
  play: scrolls("footer", false),
};
