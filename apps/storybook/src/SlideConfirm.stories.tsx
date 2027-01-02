import { SlideConfirm } from "@osechi/animated";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { expect, fireEvent, fn, waitFor } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: SlideConfirm,
  argTypes: argTypesOf(SlideConfirm),
  args: {
    doneLabel: "Paid",
    failedLabel: "Not paid",
    hint: "Press again to pay",
    label: "Slide to pay",
    onConfirm: fn(),
    onError: fn(),
    pendingLabel: "Paying",
  },
} satisfies ComponentMeta<typeof SlideConfirm>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const partOf = (button: HTMLElement, name: string) => {
  const part = button.querySelector<HTMLElement>(`.osechi-SlideConfirm-${name}`);
  if (part === null) throw new Error(`The button has no ${name}.`);
  return part;
};

const shownIn = (button: HTMLElement) => button.querySelector("[data-shown]");

const slid = async (button: HTMLElement, share: number, beforeLettingGo?: () => Promise<void>) => {
  const handle = partOf(button, "handle");
  const from = handle.getBoundingClientRect().left;
  const finger = { button: 0, isPrimary: true, pointerId: 1, pointerType: "touch" };
  const to = from + partOf(button, "rail").offsetWidth * share;
  await fireEvent.pointerDown(handle, { ...finger, clientX: from });
  await fireEvent.pointerMove(handle, { ...finger, clientX: to });
  await beforeLettingGo?.();
  await fireEvent.pointerUp(handle, { ...finger, clientX: to });
};

export const Default: Story = {
  args: { disabled: false },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay" });
    await slid(button, 1, () => expect(args.onConfirm).not.toHaveBeenCalled());
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(button).toHaveAttribute("data-status", "done"));
    await expect(shownIn(button)).toHaveTextContent("Paid");
  },
};

export const LetGoHalfway: Story = {
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay" });
    await slid(button, 0.5);
    await expect(args.onConfirm).not.toHaveBeenCalled();
    await expect(button).toHaveAttribute("data-status", "idle");
  },
};

export const EndsAtTheHalf: Story = {
  args: { confirmThreshold: 0.5, resetAfter: Infinity },
  play: async ({ args, canvas }) => {
    await slid(canvas.getByRole("button", { name: "Slide to pay" }), 0.6);
    await expect(args.onConfirm).toHaveBeenCalledOnce();
  },
};

export const ShortPress: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay" });
    await userEvent.click(button);
    await expect(shownIn(button)).toHaveTextContent("Press again to pay");
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

export const ByTheKeyboard: Story = {
  args: { resetAfter: Infinity },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay" });
    button.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(shownIn(button)).toHaveTextContent("Press again to pay"));
    await new Promise((resolve) => setTimeout(resolve, 600));
    await expect(args.onConfirm).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    await expect(args.onConfirm).toHaveBeenCalledOnce();
  },
};

export const Refused: Story = {
  args: { onConfirm: fn(() => Promise.reject(new Error("The bank refused."))) },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay" });
    await slid(button, 1);
    await waitFor(() => expect(button).toHaveAttribute("data-status", "failed"));
    await expect(args.onError).toHaveBeenCalledOnce();
    await expect(shownIn(button)).toHaveTextContent("Not paid");
  },
};

export const Pending: Story = {
  args: { status: "pending" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Paying" });
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button).toHaveAttribute("aria-disabled", "true");
  },
};

export const Done: Story = {
  args: { status: "done" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Paid" });
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expect(button).not.toHaveAttribute("aria-busy");
  },
};

export const Failed: Story = {
  args: { status: "failed" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Not paid" })).not.toHaveAttribute(
      "aria-disabled",
    );
  },
};

export const IdleForAsLongAsTheAppSays: Story = {
  args: { status: "idle" },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay" });
    await slid(button, 1);
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await expect(button).toHaveAttribute("data-status", "idle");
  },
};

export const WithoutWordsForAStatus: Story = {
  args: {
    status: "failed",
    pendingLabel: undefined,
    doneLabel: undefined,
    failedLabel: undefined,
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay" });
    await expect(partOf(button, "handle").querySelector("svg")).not.toBeNull();
  },
};

export const IconOfTheApp: Story = {
  args: { icon: "¥" },
  play: async ({ canvas }) => {
    await expect(partOf(canvas.getByRole("button"), "handle")).toHaveTextContent("¥");
  },
};

export const WordsWithElements: Story = {
  render: (args) => (
    <SlideConfirm
      {...args}
      label={
        <span>
          Slide to pay <b>¥1,200</b>
        </span>
      }
      hint={
        <span>
          Press again to pay <b>¥1,200</b>
        </span>
      }
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay ¥1,200" });
    await userEvent.click(button);
    await expect(shownIn(button)).toHaveTextContent("Press again to pay ¥1,200");
    await expect(shownIn(button)?.querySelector("b")).not.toBeNull();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Slide to pay" });
    await expect(button).toBeDisabled();
    await slid(button, 1);
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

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

export const AsWideAsItsParent: Story = {
  args: { fullWidth: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button");
    await expect(button.offsetWidth).toBe(button.parentElement?.clientWidth);
  },
};

export const LargeAndSquare: Story = {
  args: { size: "xl", radius: 0, fullWidth: false },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button");
    await expect(button.offsetWidth).toBeLessThan(button.parentElement?.clientWidth ?? 0);
    await expect(getComputedStyle(button).borderTopLeftRadius).toBe("0px");
    await expect(getComputedStyle(partOf(button, "handle")).borderTopLeftRadius).toBe("0px");
  },
};
