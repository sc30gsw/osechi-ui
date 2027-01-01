import { UndoButton } from "@osechi/animated";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: UndoButton,
  argTypes: argTypesOf(UndoButton),
  args: {
    children: "Archive",
    undoLabel: "Undo",
    onAct: fn(),
    onUndo: fn(),
    onSettle: fn(),
  },
} satisfies ComponentMeta<typeof UndoButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const phaseOf = (button: HTMLElement) => button.getAttribute("data-phase");

export const Default: Story = {
  args: { undoDuration: 6000, settledLabel: "Archived" },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Archive" });
    await userEvent.click(button);
    await expect(args.onAct).toHaveBeenCalledOnce();
    await expect(canvas.getByRole("button", { name: "Undo" })).toBe(button);
    await userEvent.click(button);
    await expect(args.onUndo, "the second press of a double click").not.toHaveBeenCalled();
    await waitFor(async () => {
      await userEvent.click(button);
      await expect(args.onUndo).toHaveBeenCalledOnce();
    });
    await expect(canvas.getByRole("button", { name: "Archive" })).toBe(button);
    await expect(args.onSettle).not.toHaveBeenCalled();
  },
};

export const TheTimeRunsOut: Story = {
  args: { undoDuration: 400, settledLabel: "Archived" },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Archive" });
    await userEvent.click(button);
    await waitFor(() => expect(phaseOf(button)).toBe("settled"));
    await expect(args.onSettle).toHaveBeenCalledOnce();
    await expect(canvas.getByRole("button", { name: "Archived" })).toBe(button);
  },
};

export const WithNoTimeLimit: Story = {
  args: { undoDuration: Infinity, children: "Hide this post", undoLabel: "Show it again" },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Hide this post" }));
    await expect(canvas.getByRole("button", { name: "Show it again" })).toBeVisible();
  },
};

export const OnlyOnce: Story = {
  args: {
    once: true,
    undoDuration: 400,
    children: "Send the invoice",
    settledLabel: "Sent",
  },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Send the invoice" });
    await userEvent.click(button);
    await waitFor(() => expect(phaseOf(button)).toBe("settled"));
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expect(button).toHaveFocus();
    await userEvent.click(button);
    await expect(args.onAct).toHaveBeenCalledOnce();
  },
};

export const LikeAButton: Story = {
  args: {
    variant: "light",
    color: "red",
    size: "lg",
    leftSection: "🗑",
    children: "Delete",
    settledLabel: "Deleted",
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Delete/u }));
    await expect(canvas.getByRole("button", { name: /Undo/u })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Archive" })).toBeDisabled();
  },
};
