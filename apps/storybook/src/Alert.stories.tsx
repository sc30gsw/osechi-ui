import { Alert, Stack } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Alert,
  argTypes: argTypesOf(Alert),
  args: { title: "Payment failed", children: "Your card was declined." },
} satisfies ComponentMeta<typeof Alert>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { withCloseButton: false },
  play: async ({ canvas }) => {
    const alert = canvas.getByRole("alert", { name: "Payment failed" });
    await expect(alert).toHaveAccessibleDescription("Your card was declined.");
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

const everyVariant = everyValueOf(meta, "variant");
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const variants = ["light", "filled", "outline", "default", "transparent", "white"] as const;

export const Variants: Story = {
  render: () => (
    <Stack>
      {variants.map((variant) => (
        <Alert variant={variant} title="Payment failed">
          {variant}
        </Alert>
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const variant of variants) {
      const alert = canvas.getByText(variant).closest('[role="alert"]');
      await expect(alert).toHaveAttribute("data-variant", variant);
    }
  },
};

export const WithId: Story = {
  args: { id: "payment" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Payment failed")).toHaveAttribute("id", "payment-title");
  },
};

export const WithIcon: Story = {
  args: { icon: "!" },
  play: async ({ canvas }) => {
    const icon = canvas.getByText("!");
    await expect(icon.getBoundingClientRect().width).toBe(24);
  },
};

export const MessageOnly: Story = {
  args: { title: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).not.toHaveAttribute("aria-labelledby");
  },
};

export const TitleOnly: Story = {
  args: { children: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).not.toHaveAttribute("aria-describedby");
  },
};

export const TellsTheAppItClosed: Story = {
  args: { withCloseButton: true, closeButtonLabel: "Dismiss", onClose: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const Closed: Story = {
  args: { withCloseButton: true, closeButtonLabel: "Dismiss", onClose: fn() },
  render: (args) => {
    const [shown, setShown] = createSignal(true);
    return (
      <Show when={shown()}>
        <Alert
          {...args}
          onClose={() => {
            args.onClose?.();
            setShown(false);
          }}
        />
      </Show>
    );
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
};

const givenColour = "oklch(0.45 0.15 260)";

export const GivenColors: Story = {
  render: () => (
    <Stack>
      <Alert color="teal" title="Teal">
        A light alert colours its title and its icon.
      </Alert>
      <Alert variant="filled" color="violet.8">
        Given shade
      </Alert>
      <Alert variant="filled" color={givenColour}>
        Given colour
      </Alert>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const alert = canvas.getByText("Given colour").closest('[role="alert"]');
    await expect(alert && getComputedStyle(alert).backgroundColor).toBe(givenColour);
  },
};

const greyReadableUnderBlackAndWhite = "#767676";

export const AutoContrast: Story = {
  render: () => (
    <Stack>
      <Alert variant="filled" color={greyReadableUnderBlackAndWhite} autoContrast>
        Dark text
      </Alert>
      <Alert variant="filled" color={greyReadableUnderBlackAndWhite} autoContrast={false}>
        White text
      </Alert>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const colorOf = (text: string) => getComputedStyle(canvas.getByText(text)).color;
    await expect(colorOf("Dark text")).not.toBe(colorOf("White text"));
  },
};

export const Radii: Story = {
  render: () => (
    <Stack>
      <Alert radius="xs">xs</Alert>
      <Alert radius="md">md</Alert>
      <Alert radius="xl">xl</Alert>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const alert = canvas.getByText("xl").closest('[role="alert"]');
    await expect(alert && getComputedStyle(alert).borderTopLeftRadius).toBe("12px");
  },
};

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export const Sizes: Story = {
  render: () => (
    <Stack>
      {sizes.map((size) => (
        <Alert size={size} title={`Payment failed (${size})`} icon="!" withCloseButton>
          Your card was declined.
        </Alert>
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    const heights = canvas
      .getAllByRole("alert")
      .map((alert) => alert.getBoundingClientRect().height);
    await expect(heights).toEqual(heights.toSorted((a, b) => a - b));
    await expect(new Set(heights).size).toBe(sizes.length);
  },
};

export const CloseButtonProps: Story = {
  args: {
    withCloseButton: true,
    onClose: fn(),
    closeButtonProps: {
      "aria-label": "Forget the payment",
      variant: "subtle",
      size: "lg",
      onClick: fn(),
    },
  },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Forget the payment" });
    await expect(button.getBoundingClientRect().width).toBe(34);
    await userEvent.click(button);
    await expect(args.closeButtonProps?.onClick).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const LongText: Story = {
  args: {
    w: 280,
    icon: "!",
    withCloseButton: true,
    title: "The payment for your order of green tea from Uji did not go through",
    children: "Check the number and the expiry date of your card, then try to pay again.",
  },
  play: async ({ canvas }) => {
    const { right } = canvas.getByRole("alert").getBoundingClientRect();
    const button = canvas.getByRole("button", { name: "Close" });
    await expect(button.getBoundingClientRect().right).toBeLessThan(right);
  },
};
