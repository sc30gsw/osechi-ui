import { Button, Modal, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  callsItsTransitionHandlersOnce,
  dialogAfterOpening,
  modalPlays,
  opener,
  overlayOf,
} from "#/modal-plays.ts";

const meta = {
  component: Modal,
  argTypes: argTypesOf(Modal),
  args: { label: "Settings", opened: false },
  render: (args) => {
    const [opened, setOpened] = createSignal(args.opened);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Modal {...args} opened={opened()} onClose={() => setOpened(false)}>
          <TextInput aria-label="Name" />
        </Modal>
      </>
    );
  },
} satisfies ComponentMeta<typeof Modal>;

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
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(overlayOf(dialog)).toBeNull();
  },
};

export const WithOverlayProps: Story = {
  args: { overlayProps: { "data-given": "overlay" } },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(overlayOf(dialog)).toHaveAttribute("data-given", "overlay");
  },
};

export const WithoutACloseButton: Story = {
  args: { withCloseButton: false },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(within(dialog).queryByRole("button", { name: "Close" })).toBeNull();
  },
};

export const WithACloseButtonOfItsOwn: Story = {
  args: { closeButtonProps: { "aria-label": "Dismiss settings", size: "lg" } },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    const close = within(dialog).getByRole("button", { name: "Dismiss settings" });
    await expect(close).toHaveAttribute("data-size", "lg");
    await userEvent.click(close);
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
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

export const Centered: Story = {
  args: { centered: true },
  play: modalPlays.centered,
};

export const BelowTheTop: Story = {
  args: { centered: false },
  play: modalPlays.notCentered,
};

export const FullScreen: Story = {
  args: { fullScreen: true },
  play: modalPlays.fullScreen,
};

export const NotFullScreen: Story = {
  args: { fullScreen: false },
  play: modalPlays.notFullScreen,
};

export const WithItsOwnLook: Story = {
  args: {
    size: "lg",
    radius: "xs",
    padding: "lg",
    shadow: "xl",
    zIndex: 300,
    yOffset: 40,
    xOffset: 24,
  },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await waitFor(() => expect(dialog.getBoundingClientRect().top).toBe(40));
    await expect(getComputedStyle(dialog).borderTopLeftRadius).not.toBe("0px");
    await expect(getComputedStyle(dialog).boxShadow).not.toBe("none");
  },
};

export const SizedToItsContent: Story = {
  args: { size: "auto" },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog.getBoundingClientRect().width).toBeLessThan(innerWidth);
  },
};

export const WithAScaleTransition: Story = {
  args: { transitionProps: { transition: "scale", duration: 150 } },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(getComputedStyle(dialog).transitionDuration).toBe("0.15s");
  },
};

export const CallsItsTransitionHandlersOnce: Story = {
  args: { onEnterTransitionEnd: fn(), onExitTransitionEnd: fn() },
  play: callsItsTransitionHandlersOnce,
};
