import { Button, Modal, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor, within } from "storybook/test";

const opener = "Open settings";
const settles = () => new Promise((resolve) => setTimeout(resolve, 400));
const pageScrollLocked = () =>
  [document.documentElement, document.body].some((node) =>
    ["hidden", "clip"].includes(getComputedStyle(node).overflow),
  );
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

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
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("dialog")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: opener }));
    const dialog = await canvas.findByRole("dialog", { name: "Settings" });
    await expect(dialog).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
};

const dialogAfterOpening = async (canvas: ReturnType<typeof within>) => {
  await userEvent.click(canvas.getByRole("button", { name: opener }));
  const dialog = await canvas.findByRole("dialog", { name: "Settings" });
  await expect(dialog).toBeVisible();
  return dialog;
};

export const ClosesOnEscape: Story = {
  args: { closeOnEscape: true },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.keyboard("{Escape}");
    await settles();
    await expect(dialog).toBeVisible();
  },
};

export const ClosesOnAPressOutside: Story = {
  args: { closeOnClickOutside: true },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    const overlay = dialog.parentElement?.querySelector("[data-slot=dialog-backdrop]");
    if (!(overlay instanceof HTMLElement)) throw new Error("the Modal drew no overlay");
    await userEvent.click(overlay);
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
};

export const StaysOpenOnAPressOutside: Story = {
  args: { closeOnClickOutside: false },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    const overlay = dialog.parentElement?.querySelector("[data-slot=dialog-backdrop]");
    if (!(overlay instanceof HTMLElement)) throw new Error("the Modal drew no overlay");
    await userEvent.click(overlay);
    await settles();
    await expect(dialog).toBeVisible();
  },
};

export const WithAnOverlay: Story = {
  args: { withOverlay: true },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog.parentElement?.querySelector("[data-slot=dialog-backdrop]")).not.toBeNull();
  },
};

export const WithoutAnOverlay: Story = {
  args: { withOverlay: false },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog.parentElement?.querySelector("[data-slot=dialog-backdrop]")).toBeNull();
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
  args: { closeButtonProps: { "aria-label": "Dismiss settings" } },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.click(within(dialog).getByRole("button", { name: "Dismiss settings" }));
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
};

export const DrawsItsBackdropWhenItsStackIdNamesNoStack: Story = {
  args: { stackId: "settings" },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    const backdrop = dialog.parentElement?.querySelector("[data-slot=dialog-backdrop]");
    await expect(backdrop).not.toBeNull();
    if (backdrop === null || backdrop === undefined) return;
    await expect(getComputedStyle(backdrop).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
};

export const KeepsItsContentWhileClosed: Story = {
  args: { keepMounted: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Name", { selector: "input" })).toBeInTheDocument();
    await expect(canvas.queryByRole("dialog", { name: "Settings" })).toBeNull();
  },
};

const rootOf = (input: HTMLElement) => {
  const root = input.closest("[class*=osechi-Modal-root]");
  if (root === null) throw new Error("the kept content has no Modal root");
  return root;
};

export const DropsItsContentWhileClosed: Story = {
  args: { keepMounted: false },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(canvas.getByLabelText("Name", { selector: "input" })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(canvas.queryByLabelText("Name", { selector: "input" })).not.toBeInTheDocument(),
    );
  },
};

export const KeepsItsContentByActivity: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Name", { selector: "input" });
    await expect(input).not.toBeVisible();
    await expect(getComputedStyle(rootOf(input)).display).not.toBe("none");
  },
};

export const HidesItsKeptContentByDisplayNone: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Name", { selector: "input" });
    await expect(input).not.toBeVisible();
    await expect(getComputedStyle(rootOf(input)).display).toBe("none");
  },
};

export const LetsFocusLeaveWithoutTrapFocus: Story = {
  args: { trapFocus: false },
  play: async ({ canvas }) => {
    await dialogAfterOpening(canvas);
    await settles();
    const behind = canvas.getByRole("button", { name: opener });
    behind.focus();
    await expect(behind).toHaveFocus();
  },
};

export const KeepsFocusInsideWithTrapFocus: Story = {
  args: { trapFocus: true },
  play: async ({ canvas }) => {
    await dialogAfterOpening(canvas);
    await settles();
    canvas.getByRole("button", { name: opener }).focus();
    await expect(canvas.getByRole("button", { name: opener })).not.toHaveFocus();
  },
};

export const LeavesFocusWhereItIsWithoutReturnFocus: Story = {
  args: { returnFocus: false },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(dialog).not.toBeVisible());
    await settles();
    await expect(canvas.getByRole("button", { name: opener })).not.toHaveFocus();
  },
};

export const ReturnsFocusToTheOpener: Story = {
  args: { returnFocus: true },
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(dialog).not.toBeVisible());
    await waitFor(() => expect(canvas.getByRole("button", { name: opener })).toHaveFocus());
  },
};

export const LetsThePageScrollWithoutLockScroll: Story = {
  args: { lockScroll: false },
  play: async ({ canvas }) => {
    await dialogAfterOpening(canvas);
    await settles();
    await expect(pageScrollLocked()).toBe(false);
  },
};

export const LocksThePageScrollWithLockScroll: Story = {
  args: { lockScroll: true },
  play: async ({ canvas }) => {
    await dialogAfterOpening(canvas);
    await waitFor(() => expect(pageScrollLocked()).toBe(true));
  },
};
