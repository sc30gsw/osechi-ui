import { Button, IconButton, Notification, type NotificationProps, Stack } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, within } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" />
    </svg>
  );
}

const meta = {
  component: Notification,
  argTypes: argTypesOf(Notification),
  args: { title: "Order sent", children: "Your green tea is on its way.", maw: 420 },
} satisfies ComponentMeta<typeof Notification>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("Your green tea is on its way.");
    await expect(canvas.getByRole("button", { name: "Close" })).toBeVisible();
  },
};

export const MessageOnly: Story = {
  args: { title: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(/^Your green tea/);
  },
};

const colors = ["blue", "teal", "red", "yellow"] as const;

export const Colors: Story = {
  render: (args) => (
    <Stack>
      {colors.map((color) => (
        <Notification {...args} color={color} title={color} />
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    const lines = canvas
      .getAllByRole("alert")
      .map((each) => getComputedStyle(each, "::before").backgroundColor);
    await expect(new Set(lines).size).toBe(colors.length);
  },
};

export const WithIcon: Story = {
  args: { color: "teal" },
  render: (args) => <Notification {...args} icon={<CheckIcon />} />,
  play: async ({ canvas }) => {
    const line = getComputedStyle(canvas.getByRole("alert"), "::before");
    await expect(line.display).toBe("none");
  },
};

const everyVariant = everyValueOf(meta, "variant", { args: { icon: "!" } });
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const variants = ["filled", "light", "transparent"] as const;

export const Variants: Story = {
  render: (args) => (
    <Stack>
      {variants.map((variant) => (
        <Notification
          {...args}
          color="teal"
          icon={<CheckIcon />}
          variant={variant}
          title={variant}
        />
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const variant of variants) {
      const notification = canvas.getByText(variant).closest('[role="alert"]');
      await expect(notification).toHaveAttribute("data-variant", variant);
    }
  },
};

const lightColour = "#ffd43b";

export const AutoContrast: Story = {
  render: (args) => (
    <Stack>
      <Notification {...args} color={lightColour} icon="!" title="Dark icon" autoContrast />
      <Notification
        {...args}
        color={lightColour}
        icon="!"
        title="White icon"
        autoContrast={false}
      />
    </Stack>
  ),
  play: async ({ canvas }) => {
    const [dark, white] = canvas.getAllByText("!").map((icon) => getComputedStyle(icon).color);
    await expect(dark).not.toBe(white);
    await expect(white).toBe("rgb(255, 255, 255)");
  },
};

const everyLoading = everyValueOf(meta, "loading");
export const EveryLoading: Story = { ...everyLoading, play: everyLoading.play };

export const Loading: Story = {
  args: { loading: true, title: "Sending your order", children: "This takes a few seconds." },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Loading" })).toBeVisible();
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("status", { name: "Loading" })).toBeNull();
  },
};

export const LoaderProps: Story = {
  args: { loading: true, loaderProps: { type: "dots", color: "violet", size: 32 } },
  play: async ({ canvas }) => {
    const loader = canvas.getByRole("status", { name: "Loading" });
    await expect(loader.getBoundingClientRect().width).toBe(32);
  },
};

const everyWithBorder = everyValueOf(meta, "withBorder");
export const EveryWithBorder: Story = { ...everyWithBorder, play: everyWithBorder.play };

export const Border: Story = {
  render: (args) => (
    <Stack>
      <Notification {...args} withBorder title="With a border" />
      <Notification {...args} withBorder={false} title="Without a border" />
    </Stack>
  ),
  play: async ({ canvas }) => {
    const widths = canvas.getAllByRole("alert").map((each) => getComputedStyle(each).borderWidth);
    await expect(widths).toEqual(["1px", "0px"]);
  },
};

export const Radii: Story = {
  render: (args) => (
    <Stack>
      <Notification {...args} radius="xs" title="xs" />
      <Notification {...args} radius="md" title="md" />
      <Notification {...args} radius="xl" title="xl" />
    </Stack>
  ),
  play: async ({ canvas }) => {
    const last = canvas.getByText("xl").closest('[role="alert"]');
    await expect(last && getComputedStyle(last).borderTopLeftRadius).toBe("12px");
  },
};

const everyWithCloseButton = everyValueOf(meta, "withCloseButton");
export const EveryWithCloseButton: Story = {
  ...everyWithCloseButton,
  play: everyWithCloseButton.play,
};

export const WithoutCloseButton: Story = {
  args: { withCloseButton: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const TellsTheAppItClosed: Story = {
  args: { withCloseButton: true, onClose: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Close" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const Closed: Story = {
  args: { withCloseButton: true, onClose: fn() },
  render: (args) => {
    const [shown, setShown] = createSignal(true);
    return (
      <Show when={shown()} fallback="Nothing is left to read.">
        <Notification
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
    await userEvent.click(canvas.getByRole("button", { name: "Close" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
};

export const CloseButtonProps: Story = {
  args: { closeButtonProps: { "aria-label": "Hide the message", size: "lg", onClick: fn() } },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Hide the message" });
    await userEvent.click(button);
    await expect(args.closeButtonProps?.onClick).toHaveBeenCalledOnce();
    await expect(button.getBoundingClientRect().width).toBe(34);
  },
};

const withUndo = (args: NotificationProps) => (
  <Notification
    {...args}
    action={
      <Button variant="default" size="sm">
        Undo
      </Button>
    }
  />
);

export const WithAction: Story = {
  args: { title: "Order cancelled", children: "We sent nothing.", onClose: fn() },
  render: (args) => {
    const [shown, setShown] = createSignal(true);
    return (
      <Show when={shown()} fallback="Your order is back in the basket.">
        <Notification
          {...args}
          action={
            <Button variant="default" size="sm" onClick={() => setShown(false)}>
              Undo
            </Button>
          }
        />
      </Show>
    );
  },
  play: async ({ args, canvas }) => {
    const action = canvas.getByRole("button", { name: "Undo" });
    await userEvent.tab();
    await expect(action).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Close" })).toHaveFocus();
    await userEvent.click(action);
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(canvas.queryByRole("alert")).toBeNull();
    await expect(canvas.getByText("Your order is back in the basket.")).toBeVisible();
  },
};

export const WithTwoActions: Story = {
  args: { maw: 480, title: "Your tea is here", children: "It waits at the door." },
  render: (args) => (
    <Notification
      {...args}
      action={
        <>
          <Button size="sm">Open</Button>
          <Button variant="default" size="sm">
            Later
          </Button>
        </>
      }
    />
  ),
  play: async ({ canvas }) => {
    const [open, later] = ["Open", "Later"].map((name) =>
      canvas.getByRole("button", { name }).getBoundingClientRect(),
    );
    await expect(open?.right).toBeLessThan(later?.left ?? 0);
  },
};

export const WithAnIconButton: Story = {
  args: { title: "Link copied", children: "It opens the order for 7 days." },
  render: (args) => (
    <Notification
      {...args}
      action={
        <IconButton variant="default" aria-label="Show the link">
          <CheckIcon />
        </IconButton>
      }
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Show the link" })).toBeVisible();
  },
};

const middleOf = (element: Element) => {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
};

export const LongTextWithAction: Story = {
  args: {
    actionPosition: "auto",
    title: "The payment for your order of green tea from Uji went through",
    children: "You get a letter with the number of the parcel as soon as it leaves our shop.",
  },
  render: withUndo,
  play: async ({ canvas }) => {
    const { right } = canvas.getByRole("alert").getBoundingClientRect();
    const action = canvas.getByRole("button", { name: "Undo" });
    const close = canvas.getByRole("button", { name: "Close" });
    await expect(action.getBoundingClientRect().right).toBeLessThan(
      close.getBoundingClientRect().left,
    );
    await expect(close.getBoundingClientRect().right).toBeLessThan(right);
    await expect(middleOf(action)).toBeCloseTo(middleOf(close), 0);
  },
};

export const ActionOnAPhone: Story = {
  globals: { viewport: { value: "mobile1" } },
  args: {
    title: "Order cancelled",
    children: "We sent nothing.",
  },
  render: withUndo,
  play: async ({ canvas }) => {
    const action = canvas.getByRole("button", { name: "Undo" }).getBoundingClientRect();
    const text = canvas.getByText("We sent nothing.").getBoundingClientRect();
    await expect(action.top).toBeGreaterThanOrEqual(text.bottom);
    await expect(action.left).toBeCloseTo(text.left, 0);
  },
};

export const ActionUnderTheText: Story = {
  args: {
    w: 420,
    actionPosition: "bottom",
    title: "Order cancelled",
    children: "We sent nothing.",
  },
  render: withUndo,
  play: async ({ canvas }) => {
    const action = canvas.getByRole("button", { name: "Undo" }).getBoundingClientRect();
    const text = canvas.getByText("We sent nothing.").getBoundingClientRect();
    await expect(action.top).toBeGreaterThanOrEqual(text.bottom);
  },
};

export const ActionBesideTheTextOnAPhone: Story = {
  globals: { viewport: { value: "mobile1" } },
  args: { actionPosition: "right", title: "Order cancelled", children: "We sent nothing." },
  render: withUndo,
  play: async ({ canvas }) => {
    const action = canvas.getByRole("button", { name: "Undo" }).getBoundingClientRect();
    const text = canvas.getByText("We sent nothing.").getBoundingClientRect();
    await expect(action.left).toBeGreaterThanOrEqual(text.right);
  },
};

const everyActionPosition = everyValueOf({ ...meta, render: withUndo }, "actionPosition", {
  args: {
    w: 420,
    title: "Order cancelled",
    children: "We sent nothing.",
  },
});

export const EveryActionPosition: Story = {
  ...everyActionPosition,
  play: async (context) => {
    await everyActionPosition.play?.(context);
    const places = context.canvas.getAllByRole("alert").map((alert) => {
      const text = within(alert).getByText("We sent nothing.").getBoundingClientRect();
      const action = within(alert).getByRole("button", { name: "Undo" }).getBoundingClientRect();
      return action.top >= text.bottom ? "under" : "beside";
    });
    await expect(places).toEqual(["beside", "under", "beside"]);
  },
};

export const LongText: Story = {
  args: {
    w: 280,
    title: "The payment for your order of green tea from Uji went through",
    children: "You get a letter with the number of the parcel as soon as it leaves our shop.",
  },
  render: (args) => <Notification {...args} icon={<CheckIcon />} />,
  play: async ({ canvas }) => {
    const { right } = canvas.getByRole("alert").getBoundingClientRect();
    const button = canvas.getByRole("button", { name: "Close" });
    await expect(button.getBoundingClientRect().right).toBeLessThan(right);
  },
};
