import { AngleSlider, Group } from "@osechi/core";
import { expect, fireEvent, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const thumbIn = (canvas: Canvas) => canvas.getByRole("slider");
const valueIn = (canvas: Canvas) => Number(thumbIn(canvas).getAttribute("aria-valuenow"));

const dragTo = async (canvas: Canvas, degrees: number) => {
  const thumb = thumbIn(canvas);
  const { left, top, width, height } = thumb.getBoundingClientRect();
  const turn = (degrees * Math.PI) / 180;
  const place = {
    clientX: left + width / 2 + (Math.sin(turn) * thumb.offsetWidth) / 3,
    clientY: top + height / 2 - (Math.cos(turn) * thumb.offsetHeight) / 3,
  };
  await fireEvent.mouseDown(thumb, place);
  await waitFor(() => expect(thumbIn(canvas)).toHaveAttribute("data-dragging"));
  await fireEvent.mouseUp(document, place);
};

const compass = [
  { value: 0, label: "N" },
  { value: 90, label: "E" },
  { value: 180, label: "S" },
  { value: 270, label: "W" },
];

const meta = {
  component: AngleSlider,
  argTypes: argTypesOf(AngleSlider),
  args: { "aria-label": "Angle", defaultValue: 45 },
  decorators: [
    (Story) => (
      <div style={{ padding: "2rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies ComponentMeta<typeof AngleSlider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { withLabel: true, disabled: false, readOnly: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("45")).toBeVisible();
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(46);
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
  args: { step: 5, largeStep: 90 },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(50);
    await userEvent.keyboard("{PageUp}");
    await expect(valueIn(canvas)).toBe(140);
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

export const LabelOfItsOwn: Story = {
  args: { formatLabel: (value: number) => `${value}°` },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("45°")).toBeVisible();
    await expect(thumbIn(canvas)).toHaveAttribute("aria-valuetext", "45°");
  },
};

export const NoLabel: Story = {
  args: { withLabel: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("45")).toBeNull();
  },
};

export const Marks: Story = {
  args: { marks: compass, size: 100, restrictToMarks: false },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(46);
  },
};

export const OnlyTheMarks: Story = {
  args: { marks: compass, size: 100, restrictToMarks: true, defaultValue: 270 },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(thumbIn(canvas)).toHaveAttribute("aria-valuetext", "N");
    await dragTo(canvas, 100);
    await waitFor(() => expect(valueIn(canvas)).toBe(90));
  },
};

export const Sizes: Story = {
  render: (props) => (
    <Group gap="lg">
      <AngleSlider {...props} aria-label="40 pixels" size={40} />
      <AngleSlider {...props} aria-label="60 pixels" />
      <AngleSlider {...props} aria-label="100 pixels" size={100} />
      <AngleSlider {...props} aria-label="Long thumb" size={100} thumbSize={40} />
    </Group>
  ),
  play: async ({ canvas }) => {
    const widths = canvas.getAllByRole("slider").map((thumb) => thumb.offsetWidth);
    await expect(widths).toEqual([40, 60, 100, 100]);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(thumbIn(canvas)).not.toHaveFocus();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(45);
  },
};

export const InAForm: Story = {
  args: { name: "angle", hiddenInputProps: { id: "angle-of-the-form" } },
  render: (props) => (
    <form aria-label="Turn">
      <AngleSlider {...props} />
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form");
    await expect(new FormData(form).get("angle")).toBe("45");
  },
};
