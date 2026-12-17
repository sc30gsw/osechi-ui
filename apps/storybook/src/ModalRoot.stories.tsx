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
} from "#/modal-plays.ts";

const meta = {
  component: Modal.Root,
  argTypes: argTypesOf(Modal.Root),
  args: { opened: false },
  render: (args) => {
    const [opened, setOpened] = createSignal(() => args.opened);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Modal.Root
          {...args}
          opened={opened()}
          onClose={() => {
            args.onClose?.();
            setOpened(false);
          }}
        >
          <Modal.Overlay />
          <Modal.Content>
            <Modal.Header>
              <Modal.Title>Settings</Modal.Title>
              <Modal.CloseButton />
            </Modal.Header>
            <Modal.Body>
              <TextInput aria-label="Name" />
            </Modal.Body>
          </Modal.Content>
        </Modal.Root>
      </>
    );
  },
} satisfies ComponentMeta<typeof Modal.Root>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Closed: Story = {
  args: { opened: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("dialog")).toBeNull();
  },
};

export const Opened: Story = {
  args: { opened: true },
  play: async ({ canvas }) => {
    const dialog = await canvas.findByRole("dialog", { name: "Settings" });
    await waitFor(() => expect(dialog).toBeVisible());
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
