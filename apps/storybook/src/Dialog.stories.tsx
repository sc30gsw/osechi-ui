import { Button, Dialog, type DialogProps, Group, Text, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn, drawnUntil } from "#/popover-plays.ts";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

function Letter() {
  return (
    <>
      <Text size="sm" fw={500} mb="xs">
        Get a letter when a new tea comes in
      </Text>
      <Group align="flex-end">
        <TextInput aria-label="Your address" placeholder="hello@example.com" flex={1} />
        <Button>Send</Button>
      </Group>
    </>
  );
}

/** The box has `contain: paint`, so a dialog rendered in place keeps to the sides of the box. In a portal it keeps to the sides of the window. A dialog has no role of its own: these stories give it `role="dialog"` and a name. */
const meta = {
  component: Dialog,
  argTypes: argTypesOf(Dialog),
  args: { opened: true, withinPortal: false },
  render: (args: DialogProps) => (
    <div style={{ contain: "paint", height: "16rem", padding: "1rem", border: "1px solid" }}>
      Your orders
      <Dialog role="dialog" aria-label="Letters" {...args}>
        <Letter />
      </Dialog>
    </div>
  ),
} satisfies ComponentMeta<typeof Dialog>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Opened: Story = {
  args: { opened: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("dialog", { name: "Letters" })).toBeVisible();
  },
};

export const NotOpened: Story = {
  args: { opened: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("dialog")).toBeNull();
  },
};

export const OpensAndCloses: Story = {
  args: { withCloseButton: true, onClose: fn(), withinPortal: true },
  render: (args) => {
    const [opened, setOpened] = createSignal(false);
    return (
      <div style={{ height: "16rem" }}>
        <Button onClick={() => setOpened((shown) => !shown)}>Letters</Button>
        <Dialog
          role="dialog"
          aria-label="Letters"
          {...args}
          opened={opened()}
          onClose={() => {
            args.onClose?.();
            setOpened(false);
          }}
        >
          <Letter />
        </Dialog>
      </div>
    );
  },
  play: async ({ args, canvas }) => {
    await expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Letters" }));
    await drawnIn(await screen.findByRole("dialog", { name: "Letters" }));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
    await drawnUntil(
      () => screen.queryByRole("dialog") === null,
      "the closed dialog is still there",
    );
  },
};

const everyWithCloseButton = everyValueOf(meta, "withCloseButton");
export const EveryWithCloseButton: Story = {
  ...everyWithCloseButton,
  play: everyWithCloseButton.play,
};

export const AsksTheAppToClose: Story = {
  args: { withCloseButton: true, onClose: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Close" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(canvas.getByRole("dialog")).toBeVisible();
  },
};

export const WithoutCloseButton: Story = {
  args: { withCloseButton: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Close" })).toBeNull();
  },
};

export const CloseButtonProps: Story = {
  args: {
    withCloseButton: true,
    closeButtonProps: { "aria-label": "Hide the letter", size: "lg", onClick: fn() },
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Hide the letter" }));
    await expect(args.closeButtonProps?.onClick).toHaveBeenCalledOnce();
  },
};

export const TopLeft: Story = {
  args: { position: { top: 20, left: 20 } },
  play: async ({ canvas }) => {
    const dialog = canvas.getByRole("dialog");
    const box = dialog.parentElement?.parentElement?.getBoundingClientRect();
    await expect(Math.round(dialog.getBoundingClientRect().top - (box?.top ?? 0))).toBe(21);
  },
};

export const BottomLeft: Story = {
  args: { position: { bottom: 20, left: 20 } },
  play: async ({ canvas }) => {
    const dialog = canvas.getByRole("dialog");
    const box = dialog.parentElement?.parentElement?.getBoundingClientRect();
    await expect(Math.round((box?.bottom ?? 0) - dialog.getBoundingClientRect().bottom)).toBe(21);
  },
};

export const Small: Story = {
  args: { size: "sm" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("dialog").offsetWidth).toBe(200);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("dialog")).width).toBe("400px");
  },
};

const everyWithBorder = everyValueOf(meta, "withBorder");
export const EveryWithBorder: Story = { ...everyWithBorder, play: everyWithBorder.play };

export const WithBorder: Story = {
  args: { withBorder: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("dialog")).borderTopWidth).toBe("1px");
  },
};

export const WithoutBorder: Story = {
  args: { withBorder: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("dialog")).borderTopWidth).toBe("0px");
  },
};

export const NoShadow: Story = {
  args: { shadow: "none" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("dialog")).boxShadow).toBe("none");
  },
};

export const Radius: Story = {
  args: { radius: "sm" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("dialog")).borderTopLeftRadius).toBe("4px");
  },
};

export const KeepMounted: Story = {
  args: { keepMounted: true, opened: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("dialog", { hidden: true })).not.toBeVisible();
  },
};

export const NotKeepMounted: Story = {
  args: { keepMounted: false, withCloseButton: true },
  render: (args) => {
    const [opened, setOpened] = createSignal(true);
    return (
      <div style={{ contain: "paint", height: "16rem" }}>
        <Button onClick={() => setOpened(true)}>Letters</Button>
        <Dialog role="dialog" {...args} opened={opened()} onClose={() => setOpened(false)}>
          <Letter />
        </Dialog>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Close" }));
    await drawnUntil(
      () => canvas.queryByRole("dialog", { hidden: true }) === null,
      "the closed dialog is still in the document",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Letters" }));
    await drawnIn(await canvas.findByRole("dialog"));
  },
};

export const WithSafeArea: Story = {
  args: { withSafeArea: true },
  play: async ({ canvas }) => {
    const layer = canvas.getByRole("dialog").parentElement;
    await expect(layer).toHaveAttribute("data-with-safe-area");
  },
};

export const WithoutSafeArea: Story = {
  args: { withSafeArea: false },
  play: async ({ canvas }) => {
    const layer = canvas.getByRole("dialog").parentElement;
    await expect(layer).not.toHaveAttribute("data-with-safe-area");
  },
};

export const ZIndex: Story = {
  args: { zIndex: 10 },
  play: async ({ canvas }) => {
    const layer = canvas.getByRole("dialog").parentElement;
    await expect(layer && getComputedStyle(layer).zIndex).toBe("10");
  },
};

export const InAPortal: Story = {
  args: { withinPortal: true, portalProps: { reuseTargetNode: false, id: "story-dialog-portal" } },
  play: async () => {
    const dialog = await screen.findByRole("dialog");
    await drawnIn(dialog);
    await expect(dialog.closest("#story-dialog-portal")).not.toBeNull();
  },
};

export const TransitionProps: Story = {
  args: { transitionProps: { transition: "slide-up", duration: 400 } },
  render: (args) => {
    const [opened, setOpened] = createSignal(false);
    return (
      <div style={{ contain: "paint", height: "16rem" }}>
        <Button onClick={() => setOpened(true)}>Slide in</Button>
        <Dialog role="dialog" aria-label="Letters" {...args} opened={opened()}>
          <Letter />
        </Dialog>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Slide in" }));
    const dialog = await canvas.findByRole("dialog");
    await drawnUntil(
      () => getComputedStyle(dialog).transitionDuration.includes("0.4s"),
      "the dialog does not slide for 0.4 seconds",
    );
    await drawnUntil(() => getComputedStyle(dialog).opacity === "1", "the dialog has not come in");
  },
};
