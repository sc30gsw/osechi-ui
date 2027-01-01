import { UndoButton } from "@osechi/animated";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { eachVariantNamed, plainVariants } from "#/variant-plays.tsx";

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

const everyVariant = everyValueOf(meta, "variant", {
  alike: [
    {
      values: ["subtle", "transparent"],
      because: { kind: "design", reason: "subtle differs from transparent only while hovered" },
    },
  ],
});
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const taken = { onAct: () => {}, onUndo: () => {}, undoLabel: "Undo" };

const namedVariants = eachVariantNamed(plainVariants, (variant) => (
  <UndoButton {...taken} variant={variant}>
    {variant}
  </UndoButton>
));
export const EachVariantIsNamedOnTheRoot: Story = { ...namedVariants, play: namedVariants.play };

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };

const everyFullWidth = everyValueOf(meta, "fullWidth");
export const EveryFullWidth: Story = { ...everyFullWidth, play: everyFullWidth.play };

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyLoading = everyValueOf(meta, "loading");
export const EveryLoading: Story = { ...everyLoading, play: everyLoading.play };

export const GivenGradient: Story = {
  args: { variant: "gradient", gradient: { from: "grape", to: "orange", deg: 135 } },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Archive" });
    await expect(getComputedStyle(button).backgroundImage).toMatch(/^linear-gradient\(135deg, /);
  },
};

export const GivenLoaderProps: Story = {
  args: { loading: true, loaderProps: { type: "dots" } },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Archive" });
    await expect(button.querySelector("[data-builtin]")).toHaveAttribute("data-builtin", "dots");
  },
};

export const ContrastingText: Story = {
  args: { color: "oklch(0.92 0.1 95)", autoContrast: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("button", { name: "Archive" })).color).not.toBe(
      "rgb(255, 255, 255)",
    );
  },
};

export const WithoutAutoContrast: Story = {
  args: { color: "#767676", autoContrast: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Archive" })).toHaveStyle({
      color: "rgb(255, 255, 255)",
    });
  },
};

export const Justified: Story = {
  args: {
    justify: "space-between",
    fullWidth: true,
    radius: "xl",
    leftSection: "L",
    rightSection: "R",
  },
  play: async ({ canvas }) => {
    const inner = canvas.getByRole("button", { name: /Archive/u }).firstElementChild;
    await expect(inner).toHaveStyle({ justifyContent: "space-between" });
  },
};

export const AsWideAsItsPlace: Story = {
  args: { fullWidth: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Archive" });
    await expect(button.offsetWidth).toBeGreaterThan(300);
  },
};

export const ReadyForAPress: Story = {
  args: { fullWidth: false, disabled: false, loading: false, once: false, undoDuration: 400 },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Archive" });
    await expect(button).toBeEnabled();
    await expect(button).not.toHaveAttribute("data-loading");
    await expect(button.offsetWidth).toBeLessThan(300);
    await userEvent.click(button);
    await waitFor(() => expect(phaseOf(button)).toBe("settled"));
    await waitFor(() => expect(phaseOf(button)).toBe("idle"), { timeout: 3000 });
    await userEvent.click(button);
    await expect(args.onAct).toHaveBeenCalledTimes(2);
  },
};

export const AsALink: Story = {
  render: () => (
    <UndoButton {...taken} component="a" href="#as-a-link">
      Open
    </UndoButton>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Open" })).toHaveAttribute("href", "#as-a-link");
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <UndoButton {...taken} renderRoot={(root) => <a href="#rendered-as-a-link" {...root} />}>
      Open
    </UndoButton>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "#rendered-as-a-link",
    );
  },
};
