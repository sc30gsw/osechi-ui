import { HoldConfirm } from "@osechi/animated";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import { eachVariantNamed, plainVariants } from "#/variant-plays.tsx";

const meta = {
  component: HoldConfirm,
  argTypes: argTypesOf(HoldConfirm),
  args: {
    children: "Delete project",
    color: "red",
    doneLabel: "Deleted",
    failedLabel: "Not deleted",
    hint: "Hold to delete",
    onConfirm: fn(),
    onError: fn(),
    pendingLabel: "Deleting",
  },
} satisfies ComponentMeta<typeof HoldConfirm>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const held = async (button: HTMLElement, whileHeld?: () => Promise<void>) => {
  await fireEvent.pointerDown(button, { button: 0, isPrimary: true, pointerType: "mouse" });
  await expect(button).toHaveAttribute("data-holding");
  await whileHeld?.();
  await waitFor(() => expect(button).toHaveAttribute("data-held"), { timeout: 3000 });
  await fireEvent.pointerUp(button, { button: 0, isPrimary: true, pointerType: "mouse" });
};

const shownIn = (button: HTMLElement) => button.querySelector("[data-shown]");

export const Default: Story = {
  args: { disabled: false },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Delete project" });
    await held(button, () => expect(args.onConfirm).not.toHaveBeenCalled());
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(button).toHaveAttribute("data-status", "done"));
    await expect(shownIn(button)).toHaveTextContent("Deleted");
  },
};

export const ShortPress: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Delete project" });
    await userEvent.click(button);
    await expect(shownIn(button)).toHaveTextContent("Hold to delete");
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

export const QuickHold: Story = {
  args: { holdDuration: 300, resetAfter: Infinity },
  play: async ({ args, canvas }) => {
    await held(canvas.getByRole("button", { name: "Delete project" }));
    await expect(args.onConfirm).toHaveBeenCalledOnce();
  },
};

export const HeldByTheKeyboard: Story = {
  args: { holdDuration: 300 },
  play: async ({ args, canvas, userEvent }) => {
    canvas.getByRole("button", { name: "Delete project" }).focus();
    await userEvent.keyboard("{Enter>}");
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalledOnce());
    await userEvent.keyboard("{/Enter}");
  },
};

export const Refused: Story = {
  args: {
    holdDuration: 300,
    onConfirm: fn(() => Promise.reject(new Error("The server refused."))),
  },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Delete project" });
    await held(button);
    await waitFor(() => expect(button).toHaveAttribute("data-status", "failed"));
    await expect(args.onError).toHaveBeenCalledOnce();
    await expect(shownIn(button)).toHaveTextContent("Not deleted");
  },
};

export const Pending: Story = {
  args: { status: "pending" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /Deleting/ });
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button).toHaveAttribute("aria-disabled", "true");
  },
};

export const Done: Story = {
  args: { status: "done" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /Deleted/ });
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expect(button).not.toHaveAttribute("aria-busy");
  },
};

export const Failed: Story = {
  args: { status: "failed" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /Not deleted/ })).not.toHaveAttribute(
      "aria-disabled",
    );
  },
};

export const MarkInPlaceOfTheIcon: Story = {
  args: { leftSection: "🗑", status: "failed" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /Not deleted/ });
    await waitFor(() => expect(within(button).getByText("🗑")).not.toBeVisible());
  },
};

export const IdleForAsLongAsTheAppSays: Story = {
  args: { status: "idle", holdDuration: 300 },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Delete project" });
    await held(button);
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await expect(button).toHaveAttribute("data-status", "idle");
  },
};

export const WithoutWordsForAStatus: Story = {
  args: {
    status: "done",
    pendingLabel: undefined,
    doneLabel: undefined,
    failedLabel: undefined,
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /Delete project/ });
    await expect(shownIn(button)).toHaveTextContent("");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Delete project" })).toBeDisabled();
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

const namedVariants = eachVariantNamed(plainVariants, (variant) => (
  <HoldConfirm variant={variant} hint="Hold" onConfirm={() => undefined}>
    {variant}
  </HoldConfirm>
));
export const EachVariantIsNamedOnTheRoot: Story = { ...namedVariants, play: namedVariants.play };

const everyUnstyled = everyValueOf(meta, "unstyled", { args: { c: "text", bg: "surface" } });
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };

const everyFullWidth = everyValueOf(meta, "fullWidth");
export const EveryFullWidth: Story = { ...everyFullWidth, play: everyFullWidth.play };

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const textColour = (button: HTMLElement) => getComputedStyle(button).color;

export const ContrastingText: Story = {
  args: { color: "oklch(0.92 0.1 95)", autoContrast: true },
  play: async ({ canvas }) => {
    await expect(textColour(canvas.getByRole("button"))).not.toBe("rgb(255, 255, 255)");
  },
};

export const WhiteTextOnAnyColour: Story = {
  args: { color: "oklch(0.45 0.15 260)", autoContrast: false },
  play: async ({ canvas }) => {
    await expect(textColour(canvas.getByRole("button"))).toBe("rgb(255, 255, 255)");
  },
};

export const Gradient: Story = {
  args: { variant: "gradient", gradient: { from: "red", to: "orange", deg: 90 } },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("button")).backgroundImage).toContain(
      "linear-gradient(90deg",
    );
  },
};

export const LargeAndSquare: Story = {
  args: { size: "lg", radius: 0, fullWidth: false },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button");
    await expect(button.offsetWidth).toBeLessThan(button.parentElement?.clientWidth ?? 0);
    const { borderTopLeftRadius, fontSize } = getComputedStyle(button);
    await expect([borderTopLeftRadius, fontSize]).toEqual(["0px", "18px"]);
  },
};

export const GivenLoaderProps: Story = {
  args: { status: "pending", pendingLabel: undefined, loaderProps: { type: "dots" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button").querySelector("[data-builtin]")).toHaveAttribute(
      "data-builtin",
      "dots",
    );
  },
};

export const Justified: Story = {
  args: { fullWidth: true, justify: "space-between", leftSection: "L", rightSection: "R" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button");
    await expect(button.offsetWidth).toBe(button.parentElement?.clientWidth);
    const inner = button.firstElementChild;
    await expect(getComputedStyle(inner as Element).justifyContent).toBe("space-between");
  },
};
