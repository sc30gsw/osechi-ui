import { SendButton } from "@osechi/animated";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { expect, fn, waitFor } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import { eachVariantNamed, plainVariants } from "#/variant-plays.tsx";

const meta = {
  component: SendButton,
  argTypes: argTypesOf(SendButton),
  args: {
    children: "Send",
    doneLabel: "Sent",
    failedLabel: "Not sent",
    onError: fn(),
    onSend: fn(),
    pendingLabel: "Sending",
  },
} satisfies ComponentMeta<typeof SendButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const shownIn = (button: HTMLElement) => button.querySelector("[data-shown]");

export const Default: Story = {
  args: { disabled: false, type: "button" },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Send" });
    await userEvent.click(button);
    await expect(args.onSend).toHaveBeenCalledOnce();
    await expect(button).toHaveAttribute("data-status", "pending");
    await waitFor(() => expect(button).toHaveAttribute("data-status", "done"));
    await expect(shownIn(button)).toHaveTextContent("Sent");
  },
};

export const ByTheKeyboard: Story = {
  args: { resetAfter: Infinity },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Send" });
    button.focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onSend).toHaveBeenCalledOnce();
    await waitFor(() => expect(button).toHaveAttribute("data-status", "done"));
  },
};

export const Refused: Story = {
  args: { onSend: fn(() => Promise.reject(new Error("No connection."))) },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Send" });
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute("data-status", "failed"));
    await expect(args.onError).toHaveBeenCalledOnce();
    await expect(shownIn(button)).toHaveTextContent("Not sent");
  },
};

export const Pending: Story = {
  args: { status: "pending", loaderProps: { type: "dots" } },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Sending" });
    await expect(button.querySelector("[data-builtin]")).toHaveAttribute("data-builtin", "dots");
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button).toHaveAttribute("aria-disabled", "true");
  },
};

export const Done: Story = {
  args: { status: "done" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Sent" })).not.toHaveAttribute("aria-busy");
  },
};

export const Failed: Story = {
  args: { status: "failed" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Not sent" })).not.toHaveAttribute(
      "aria-disabled",
    );
  },
};

const submitted = fn((event: Event) => event.preventDefault());

export const InAForm: Story = {
  render: () => (
    <form onSubmit={submitted}>
      <SendButton
        type="submit"
        status="idle"
        pendingLabel="Sending"
        doneLabel="Sent"
        failedLabel="Not sent"
      >
        Send
      </SendButton>
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    submitted.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(submitted).toHaveBeenCalledOnce();
  },
};

export const IconOfTheApp: Story = {
  args: { icon: () => "★" },
  play: async ({ canvas }) => {
    await expect(shownIn(canvas.getByRole("button"))).toHaveTextContent("★");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Send" });
    await expect(button).toBeDisabled();
    button.click();
    await expect(args.onSend).not.toHaveBeenCalled();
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
  <SendButton
    variant={variant}
    pendingLabel="Sending"
    doneLabel="Sent"
    failedLabel="Not sent"
    onSend={() => undefined}
  >
    {variant}
  </SendButton>
));
export const EachVariantIsNamedOnTheRoot: Story = { ...namedVariants, play: namedVariants.play };

const everyUnstyled = everyValueOf(meta, "unstyled", {
  args: { c: "text", style: { "background-color": "var(--osechi-color-surface)" } },
});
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

export const FullWidth: Story = {
  args: { fullWidth: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button");
    await expect(button.offsetWidth).toBe(button.parentElement?.clientWidth);
  },
};
