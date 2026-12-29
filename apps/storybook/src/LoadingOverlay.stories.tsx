import { Button, LoadingOverlay, type LoadingOverlayProps, Paper, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: LoadingOverlay,
  argTypes: argTypesOf(LoadingOverlay),
  args: { visible: true },
  render: (args: LoadingOverlayProps) => (
    <div style={{ position: "relative", padding: "1rem", "max-width": "24rem" }}>
      <TextInput label="Your name" />
      <LoadingOverlay {...args} data-testid="loading-overlay" />
    </div>
  ),
} satisfies ComponentMeta<typeof LoadingOverlay>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("Loading");
    await expect(getComputedStyle(canvas.getByTestId("loading-overlay")).zIndex).toBe("400");
  },
};

export const Hidden: Story = {
  args: { visible: false, transitionProps: { keepMounted: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("loading-overlay")).not.toBeVisible();
  },
};

export const OverARoundedCard: Story = {
  render: (args) => (
    <Paper p="xl" radius="xl" withBorder style={{ position: "relative", "max-width": "24rem" }}>
      <TextInput label="Your name" />
      <LoadingOverlay {...args} data-testid="loading-overlay" />
    </Paper>
  ),
  play: async ({ canvas }) => {
    const overlay = canvas.getByTestId("loading-overlay");
    const card = overlay.parentElement;
    const cornerOf = (element: Element) => getComputedStyle(element).borderTopLeftRadius;
    await expect(cornerOf(overlay)).not.toBe("0px");
    await expect(cornerOf(overlay)).toBe(card === null ? "" : cornerOf(card));
  },
};

export const ZIndex: Story = {
  args: { zIndex: 10 },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("loading-overlay")).zIndex).toBe("10");
  },
};

export const LeavesAndEntersCallingItsHandlers: Story = {
  args: {
    transitionProps: { duration: 50 },
    onEnter: fn(),
    onEntered: fn(),
    onExit: fn(),
    onExited: fn(),
  },
  render: (args) => {
    const [visible, setVisible] = createSignal(args.visible);
    return (
      <>
        <Button onClick={() => setVisible((shown) => !shown)}>Toggle</Button>
        <div style={{ position: "relative", padding: "1rem", "max-width": "24rem" }}>
          <TextInput label="Your name" />
          <LoadingOverlay {...args} visible={visible()} data-testid="loading-overlay" />
        </div>
      </>
    );
  },
  play: async ({ args, canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Toggle" });
    await userEvent.click(toggle);
    await waitFor(() => expect(args.onExited).toHaveBeenCalledOnce());
    await expect(args.onExit).toHaveBeenCalledOnce();
    await waitFor(() => expect(canvas.queryByTestId("loading-overlay")).toBeNull());
    await userEvent.click(toggle);
    await waitFor(() => expect(args.onEntered).toHaveBeenCalledOnce());
    await expect(args.onEnter).toHaveBeenCalledOnce();
    await drawnIn(await canvas.findByTestId("loading-overlay"));
  },
};

export const LoaderProps: Story = {
  args: { loaderProps: { type: "bars", color: "teal", size: "lg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status").querySelector("[data-type]")).toHaveAttribute(
      "data-type",
      "bars",
    );
  },
};

export const OwnContent: Story = {
  args: { loadingLabel: "", loaderProps: { children: "Saving your profile" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(/^Saving your profile$/u);
  },
};

export const LoadingLabel: Story = {
  args: { loadingLabel: "Saving your profile" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(/^Saving your profile$/u);
    await expect(canvas.getByText("Saving your profile").offsetWidth).toBe(1);
  },
};

export const OverlayProps: Story = {
  args: { overlayProps: { blur: 2, radius: "md", backgroundOpacity: 0.4 } },
  play: async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector(".osechi-Overlay-root");
    await expect(overlay).not.toBeNull();
    await expect(overlay ? getComputedStyle(overlay).backdropFilter : "").toBe("blur(2px)");
  },
};

export const EveryVisible: Story = {
  ...everyValueOf(meta, "visible"),
  play: everyValueOf(meta, "visible").play,
};
