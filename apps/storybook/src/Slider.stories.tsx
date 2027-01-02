import { Input, Slider, Stack } from "@osechi/core";
import { For } from "solid-js";
import { expect, fireEvent, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnUntil } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const thumbIn = (canvas: Canvas) => canvas.getByRole("slider");
const valueIn = (canvas: Canvas) => Number(thumbIn(canvas).getAttribute("aria-valuenow"));

const dragTo = async (canvas: Canvas, share: number) => {
  const track = thumbIn(canvas).parentElement as HTMLElement;
  const { left, top, width, height } = track.getBoundingClientRect();
  const place = { clientX: left + width * share, clientY: top + height / 2 };
  await fireEvent.mouseDown(track, place);
  await waitFor(() => expect(thumbIn(canvas)).toHaveAttribute("data-dragging"));
  await fireEvent.mouseUp(document);
};

const partIn = (canvas: Canvas, part: keyof typeof Slider.classes) =>
  thumbIn(canvas)
    .closest(`.${Slider.classes.root}`)
    ?.parentElement?.querySelector(`.${Slider.classes[part]}`) ?? thumbIn(canvas);

const isBarInColor = (canvas: Canvas) =>
  getComputedStyle(partIn(canvas, "bar")).backgroundColor ===
  getComputedStyle(thumbIn(canvas)).backgroundColor;

const quarters = [
  { value: 25, label: "25%" },
  { value: 50, label: "50%" },
  { value: 75, label: "75%" },
];

const meta = {
  component: Slider,
  argTypes: argTypesOf(Slider),
  args: { thumbLabel: "Volume", defaultValue: 40 },
  decorators: [
    (Story) => (
      <div style={{ padding: "3rem 1rem", "max-width": "28rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies ComponentMeta<typeof Slider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Dragged: Story = {
  args: { onChange: fn(), onChangeEnd: fn() },
  play: async ({ args, canvas }) => {
    await dragTo(canvas, 0.75);
    await waitFor(() => expect(args.onChangeEnd).toHaveBeenCalledExactlyOnceWith(75));
    await expect(args.onChange).toHaveBeenLastCalledWith(75);
    await expect(valueIn(canvas)).toBe(75);
  },
};

export const ByKeyboard: Story = {
  args: { step: 5, largeStep: 20, disabled: false, orientation: "horizontal" },
  play: async ({ canvas }) => {
    await expect(thumbIn(canvas)).toHaveAttribute("aria-orientation", "horizontal");
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(45);
    await userEvent.keyboard("{PageUp}");
    await expect(valueIn(canvas)).toBe(65);
    await userEvent.keyboard("{End}");
    await expect(valueIn(canvas)).toBe(100);
  },
};

export const HeldByTheApp: Story = {
  args: { value: 30 },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(30);
  },
};

export const LabelAlwaysOn: Story = { args: { labelAlwaysOn: true } };

export const LabelOfItsOwn: Story = {
  args: { label: (value: number) => `${value} °C`, labelAlwaysOn: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("40 °C")).toBeVisible();
  },
};

export const NoLabel: Story = {
  args: { label: null },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveTextContent("");
  },
};

export const LabelOnHover: Story = {
  args: { labelAlwaysOn: false, showLabelOnHover: true },
  play: async ({ canvas }) => {
    await expect(thumbIn(canvas)).toHaveTextContent("");
    await userEvent.hover(thumbIn(canvas));
    await expect(thumbIn(canvas)).toHaveTextContent("40");
    await userEvent.unhover(thumbIn(canvas));
    await waitFor(() => expect(thumbIn(canvas)).toHaveTextContent(""));
  },
};

export const LabelOnFocusOnly: Story = {
  args: { showLabelOnHover: false },
  play: async ({ canvas }) => {
    await userEvent.hover(thumbIn(canvas));
    await expect(thumbIn(canvas)).toHaveTextContent("");
    await userEvent.tab();
    await expect(thumbIn(canvas)).toHaveTextContent("40");
  },
};

export const LabelTransition: Story = {
  args: { labelTransitionProps: { transition: "pop", duration: 150 } },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await drawnUntil(
      () => thumbIn(canvas).textContent === "40",
      "the thumb with the focus shows no label",
    );
  },
};

export const Marks: Story = {
  args: { marks: quarters, restrictToMarks: false },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(41);
  },
};

export const OnlyTheMarks: Story = {
  args: { marks: [...quarters, { value: 90, hidden: true }], restrictToMarks: true },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valueIn(canvas)).toBe(50);
    await dragTo(canvas, 1);
    await expect(valueIn(canvas)).toBe(90);
  },
};

export const Decimals: Story = {
  args: { min: 0, max: 1, step: 0.05, defaultValue: 0.2, precision: 2 },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect(valueIn(canvas)).toBe(0.3);
  },
};

export const Domain: Story = {
  args: { domain: [0, 100], min: 20, max: 80 },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{Home}");
    await expect(valueIn(canvas)).toBe(20);
  },
};

const sizeOf = (power: number) => {
  const units = ["KB", "MB", "GB"];
  const unit = Math.min(units.length - 1, Math.floor(power / 10));
  return `${2 ** (power - unit * 10)} ${units[unit]}`;
};

export const Scaled: Story = {
  args: {
    min: 2,
    max: 30,
    defaultValue: 10,
    scale: (power: number) => 2 ** power,
    label: (size: number) => sizeOf(Math.log2(size)),
    thumbValueText: (size: number) => sizeOf(Math.log2(size)),
    labelAlwaysOn: true,
  },
  play: async ({ canvas }) => {
    await expect(thumbIn(canvas)).toHaveAttribute("aria-valuetext", "1 MB");
    await expect(valueIn(canvas)).toBe(1024);
  },
};

export const StartPoint: Story = {
  args: { min: -100, max: 100, defaultValue: 40, startPointValue: 0, marks: [{ value: 0 }] },
};

export const FilledBeforeTheThumb: Story = {
  args: { inverted: false },
  play: async ({ canvas }) => {
    await expect(isBarInColor(canvas)).toBe(true);
  },
};

export const Inverted: Story = {
  args: { inverted: true, marks: quarters },
  play: async ({ canvas }) => {
    await expect(isBarInColor(canvas)).toBe(false);
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical", marks: quarters },
  play: async ({ canvas }) => {
    await expect(thumbIn(canvas)).toHaveAttribute("aria-orientation", "vertical");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowUp}");
    await expect(valueIn(canvas)).toBe(41);
  },
};

export const Disabled: Story = {
  args: { disabled: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(thumbIn(canvas)).not.toHaveFocus();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export const EverySize: Story = {
  render: (args) => (
    <Stack>
      <For each={sizes}>{(size) => <Slider {...args} thumbLabel={size} size={size} />}</For>
    </Stack>
  ),
};

const variants = ["default", "filled", "white"] as const;

export const LightThumb: Story = {
  args: { variant: "default" },
  play: async ({ canvas }) => {
    await expect(partIn(canvas, "root")).toHaveAttribute("data-variant", "default");
  },
};

export const FilledThumb: Story = {
  args: { variant: "filled" },
  play: async ({ canvas }) => {
    await expect(partIn(canvas, "root")).toHaveAttribute("data-variant", "filled");
  },
};

export const WhiteThumb: Story = {
  args: { variant: "white" },
  play: async ({ canvas }) => {
    await expect(partIn(canvas, "root")).toHaveAttribute("data-variant", "white");
  },
};

export const EveryVariant: Story = {
  render: (args) => (
    <Stack>
      <For each={variants}>
        {(variant) => <Slider {...args} thumbLabel={variant} variant={variant} />}
      </For>
    </Stack>
  ),
};

const colors = ["red", "green", "yellow", "grape"] as const;

export const EveryColor: Story = {
  render: (args) => (
    <Stack>
      <For each={colors}>{(color) => <Slider {...args} thumbLabel={color} color={color} />}</For>
    </Stack>
  ),
};

export const Thick: Story = {
  args: { look: "thick" },
  play: async ({ canvas }) => {
    const { width, height } = thumbIn(canvas).getBoundingClientRect();
    await expect(width).toBeGreaterThan(height);
  },
};

export const Thin: Story = {
  args: {
    look: "thin",
    marks: [
      { value: 20, label: "20%" },
      { value: 50, label: "50%" },
      { value: 80, label: "80%" },
    ],
  },
  play: async ({ canvas }) => {
    const { width, height } = thumbIn(canvas).getBoundingClientRect();
    await expect(width).toBe(height);
  },
};

export const ThinInEverySize: Story = {
  render: (args) => (
    <Stack>
      <For each={sizes}>
        {(size) => <Slider {...args} look="thin" thumbLabel={size} size={size} />}
      </For>
    </Stack>
  ),
};

export const ThinInEveryVariant: Story = {
  render: (args) => (
    <Stack>
      <For each={["default", "filled", "white"] as const}>
        {(variant) => <Slider {...args} look="thin" thumbLabel={variant} variant={variant} />}
      </For>
    </Stack>
  ),
};

export const LightContrast: Story = {
  args: { color: "yellow", variant: "filled", autoContrast: false, thumbChildren: "♪" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("♪")).color).toBe("rgb(255, 255, 255)");
  },
};

export const DarkContrast: Story = {
  args: { color: "yellow", variant: "filled", autoContrast: true, thumbChildren: "♪" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("♪")).color).not.toBe("rgb(255, 255, 255)");
  },
};

export const Square: Story = { args: { radius: 0 } };

export const LargeThumb: Story = {
  args: { size: "xs", thumbSize: 28, thumbChildren: "♪" },
};

export const PropsOfTheParts: Story = {
  args: {
    name: "volume",
    thumbProps: { title: "Drag me" },
    hiddenInputProps: { form: "settings" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle("Drag me")).toBe(thumbIn(canvas));
    await expect(partIn(canvas, "root").querySelector("input")).toHaveAttribute("form", "settings");
  },
};

export const NamedByItsWrapper: Story = {
  args: { thumbLabel: undefined, name: "volume" },
  render: (args) => (
    <Input.Wrapper label="Volume" description="Of the speakers">
      <Slider {...args} />
    </Input.Wrapper>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider", { name: "Volume" })).toHaveAccessibleDescription(
      "Of the speakers",
    );
  },
};
