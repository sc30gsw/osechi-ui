import { ColorWheel, Group } from "@osechi/core";
import { expect, fireEvent, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const thumbIn = (canvas: Canvas) => canvas.getByRole("slider");
const valueIn = (canvas: Canvas) => Number(thumbIn(canvas).getAttribute("aria-valuenow"));

const dragTo = async (canvas: Canvas, degrees: number) => {
  const wheel = thumbIn(canvas).parentElement as HTMLElement;
  const { left, top, width, height } = wheel.getBoundingClientRect();
  const turn = (degrees * Math.PI) / 180;
  const place = {
    clientX: left + width / 2 + Math.sin(turn) * 78,
    clientY: top + height / 2 - Math.cos(turn) * 78,
  };
  await fireEvent.mouseDown(wheel, place);
  await waitFor(() => expect(thumbIn(canvas)).toHaveAttribute("data-dragging"));
  await fireEvent.mouseUp(document, place);
};

const meta = {
  component: ColorWheel,
  argTypes: argTypesOf(ColorWheel),
  args: { "aria-label": "Hue", defaultValue: 45 },
  decorators: [
    (Story) => (
      <div style={{ padding: "2rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies ComponentMeta<typeof ColorWheel>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { withThumbIndicator: true, disabled: false },
  play: async ({ canvas }) => {
    await expect(thumbIn(canvas)).not.toHaveAttribute("data-hidden");
    await expect(thumbIn(canvas)).toHaveAttribute("aria-valuetext", "45°");
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveFocus();
  },
};

export const NamedHue: Story = {
  args: { "aria-valuetext": "Orange" },
  play: async ({ canvas }) => {
    await expect(thumbIn(canvas)).toHaveAttribute("aria-valuetext", "Orange");
  },
};

export const Dragged: Story = {
  args: { step: 15, onChange: fn(), onChangeEnd: fn(), onScrubStart: fn(), onScrubEnd: fn() },
  play: async ({ args, canvas }) => {
    await dragTo(canvas, 90);
    await waitFor(() => expect(args.onScrubEnd).toHaveBeenCalledOnce());
    await expect(args.onScrubStart).toHaveBeenCalledOnce();
    await expect(args.onChange).toHaveBeenLastCalledWith(90);
    await expect(args.onChangeEnd).toHaveBeenCalledExactlyOnceWith(90);
    await expect(valueIn(canvas)).toBe(90);
  },
};

export const ByKeyboard: Story = {
  args: { step: 5 },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(50);
    await userEvent.keyboard("{PageUp}");
    await expect(valueIn(canvas)).toBe(100);
    await userEvent.keyboard("{End}");
    await expect(valueIn(canvas)).toBe(355);
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(0);
  },
};

export const HeldByTheApp: Story = {
  args: { value: 45 },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(45);
  },
};

export const Sizes: Story = {
  render: (props) => (
    <Group gap="lg">
      <ColorWheel {...props} aria-label="120 pixels" size={120} />
      <ColorWheel {...props} aria-label="Thick ring" thickness={40} />
      <ColorWheel {...props} aria-label="Small thumb" thumbSize={12} />
    </Group>
  ),
  play: async ({ canvas }) => {
    const widths = canvas.getAllByRole("slider").map((thumb) => thumb.offsetWidth);
    await expect(widths).toEqual([20, 36, 12]);
  },
};

export const SoftColors: Story = { args: { saturation: 60, lightness: 75 } };

export const NoThumb: Story = {
  args: { withThumbIndicator: false },
  play: async ({ canvas }) => {
    await expect(thumbIn(canvas)).toHaveAttribute("data-hidden");
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveFocus();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(thumbIn(canvas)).not.toHaveFocus();
  },
};

export const InAForm: Story = {
  args: { name: "hue", hiddenInputProps: { id: "hue-of-the-form" } },
  render: (props) => (
    <form aria-label="Paint">
      <ColorWheel {...props} />
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form");
    await expect(new FormData(form).get("hue")).toBe("45");
  },
};
