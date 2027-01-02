import { Input, RangeSlider, Stack } from "@osechi/core";
import { For } from "solid-js";
import { expect, fireEvent, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnUntil } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const thumbsIn = (canvas: Canvas): HTMLElement[] => canvas.getAllByRole("slider");
const valuesIn = (canvas: Canvas) =>
  thumbsIn(canvas).map((thumb) => Number(thumb.getAttribute("aria-valuenow")));
const rootIn = (canvas: Canvas) =>
  thumbsIn(canvas)[0]?.closest(`.${RangeSlider.classes.root}`) ?? null;

const dragTo = async (canvas: Canvas, share: number) => {
  const track = rootIn(canvas)?.querySelector(`.${RangeSlider.classes.track}`);
  if (!track) throw new Error("The track is not shown.");
  const { left, top, width, height } = track.getBoundingClientRect();
  const place = { clientX: left + width * share, clientY: top + height / 2 };
  await fireEvent.mouseDown(track, place);
  await waitFor(() => expect(thumbsIn(canvas)[0]).toHaveAttribute("data-dragging"));
  await fireEvent.mouseUp(document);
};

const quarters = [
  { value: 25, label: "25%" },
  { value: 50, label: "50%" },
  { value: 75, label: "75%" },
];

const meta = {
  component: RangeSlider,
  argTypes: argTypesOf(RangeSlider),
  args: { thumbFromLabel: "Lowest price", thumbToLabel: "Highest price", defaultValue: [20, 60] },
  decorators: [
    (Story) => (
      <div style={{ padding: "3rem 1rem", "max-width": "28rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies ComponentMeta<typeof RangeSlider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Dragged: Story = {
  args: { onChange: fn(), onChangeEnd: fn() },
  play: async ({ args, canvas }) => {
    await dragTo(canvas, 0.75);
    await waitFor(() => expect(args.onChangeEnd).toHaveBeenCalledExactlyOnceWith([20, 75]));
    await expect(args.onChange).toHaveBeenLastCalledWith([20, 75]);
    await expect(valuesIn(canvas)).toEqual([20, 75]);
  },
};

export const ByKeyboard: Story = {
  args: { step: 5, largeStep: 20, disabled: false, orientation: "horizontal" },
  play: async ({ canvas }) => {
    await expect(thumbsIn(canvas)[0]).toHaveAttribute("aria-orientation", "horizontal");
    await userEvent.tab();
    await expect(thumbsIn(canvas)[0]).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valuesIn(canvas)).toEqual([25, 60]);
    await userEvent.tab();
    await expect(thumbsIn(canvas)[1]).toHaveFocus();
    await userEvent.keyboard("{PageUp}");
    await expect(valuesIn(canvas)).toEqual([25, 80]);
  },
};

export const HeldByTheApp: Story = {
  args: { value: [30, 70] },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valuesIn(canvas)).toEqual([30, 70]);
  },
};

export const PushesTheOtherThumb: Story = {
  args: { defaultValue: [40, 50], minRange: 10, pushOnOverlap: true },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{PageUp}");
    await expect(valuesIn(canvas)).toEqual([50, 60]);
  },
};

export const StopsAtTheOtherThumb: Story = {
  args: { defaultValue: [40, 60], minRange: 10, pushOnOverlap: false },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{Shift>}{ArrowUp}{ArrowUp}{/Shift}");
    await expect(valuesIn(canvas)).toEqual([50, 60]);
  },
};

export const NoFurtherApart: Story = {
  args: { defaultValue: [20, 50], maxRange: 30 },
  play: async ({ canvas }) => {
    await dragTo(canvas, 0.8);
    await waitFor(() => expect(valuesIn(canvas)).toEqual([50, 80]));
  },
};

export const OnOneValue: Story = {
  args: { defaultValue: [50, 50], minRange: 0 },
  play: async ({ canvas }) => {
    await dragTo(canvas, 0.75);
    await waitFor(() => expect(valuesIn(canvas)).toEqual([50, 75]));
  },
};

export const LabelsAlwaysOn: Story = {
  args: { label: (value: number) => `¥${value}00`, labelAlwaysOn: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("¥2000")).toBeVisible();
    await expect(canvas.getByText("¥6000")).toBeVisible();
  },
};

export const LabelsOnHover: Story = {
  args: { labelAlwaysOn: false, showLabelOnHover: true },
  play: async ({ canvas }) => {
    const [lower, upper] = thumbsIn(canvas);
    await userEvent.hover(lower as HTMLElement);
    await expect(upper).toHaveTextContent("60");
    await userEvent.unhover(lower as HTMLElement);
    await waitFor(() => expect(upper).toHaveTextContent(""));
  },
};

export const LabelOnFocusOnly: Story = {
  args: { showLabelOnHover: false, labelTransitionProps: { transition: "pop", duration: 150 } },
  play: async ({ canvas }) => {
    const [lower, upper] = thumbsIn(canvas);
    await userEvent.hover(lower as HTMLElement);
    await expect(lower).toHaveTextContent("");
    await userEvent.tab();
    await drawnUntil(() => lower?.textContent === "20", "the thumb with the focus shows no label");
    await expect(upper).toHaveTextContent("");
  },
};

export const Marks: Story = {
  args: { marks: quarters, restrictToMarks: false },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valuesIn(canvas)).toEqual([21, 60]);
  },
};

export const OnlyTheMarks: Story = {
  args: { marks: quarters, restrictToMarks: true, defaultValue: [25, 50] },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(valuesIn(canvas)).toEqual([50, 75]);
  },
};

export const Decimals: Story = {
  args: { min: 0, max: 1, step: 0.05, minRange: 0.1, defaultValue: [0.2, 0.7], precision: 2 },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect(valuesIn(canvas)).toEqual([0.3, 0.7]);
  },
};

export const Domain: Story = {
  args: { domain: [0, 100], min: 20, max: 80, defaultValue: [30, 60] },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{Home}");
    await expect(valuesIn(canvas)).toEqual([20, 60]);
  },
};

export const Scaled: Story = {
  args: {
    min: 0,
    max: 10,
    minRange: 1,
    defaultValue: [2, 5],
    scale: (power: number) => 2 ** power,
    thumbValueText: (size: number) => `${size} MB`,
    labelAlwaysOn: true,
  },
  play: async ({ canvas }) => {
    await expect(thumbsIn(canvas)[0]).toHaveAttribute("aria-valuetext", "4 MB");
    await expect(valuesIn(canvas)).toEqual([4, 32]);
  },
};

const filledMarksIn = (canvas: Canvas) =>
  [...(rootIn(canvas)?.querySelectorAll(`.${RangeSlider.classes.mark}`) ?? [])].map((mark) =>
    mark.hasAttribute("data-filled"),
  );

export const FilledBetween: Story = {
  args: { inverted: false, marks: quarters },
  play: async ({ canvas }) => {
    await expect(filledMarksIn(canvas)).toEqual([true, true, false]);
  },
};

export const Inverted: Story = {
  args: { inverted: true, marks: quarters },
  play: async ({ canvas }) => {
    await expect(filledMarksIn(canvas)).toEqual([false, false, true]);
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical", marks: quarters },
  play: async ({ canvas }) => {
    await expect(thumbsIn(canvas)[0]).toHaveAttribute("aria-orientation", "vertical");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowUp}");
    await expect(valuesIn(canvas)).toEqual([21, 60]);
  },
};

export const Disabled: Story = {
  args: { disabled: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(thumbsIn(canvas)[0]).not.toHaveFocus();
    await fireEvent.keyDown(thumbsIn(canvas)[0], { key: "ArrowUp" });
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export const EverySize: Story = {
  args: { thumbFromLabel: undefined, thumbToLabel: undefined },
  render: (args) => (
    <Stack>
      <For each={sizes}>{(size) => <RangeSlider {...args} thumbLabel={size} size={size} />}</For>
    </Stack>
  ),
};

export const LightThumbs: Story = {
  args: { variant: "default" },
  play: async ({ canvas }) => {
    await expect(rootIn(canvas)).toHaveAttribute("data-variant", "default");
  },
};

export const FilledThumbs: Story = {
  args: { variant: "filled" },
  play: async ({ canvas }) => {
    await expect(rootIn(canvas)).toHaveAttribute("data-variant", "filled");
  },
};

export const WhiteThumbs: Story = {
  args: { variant: "white" },
  play: async ({ canvas }) => {
    await expect(rootIn(canvas)).toHaveAttribute("data-variant", "white");
  },
};

export const Thick: Story = {
  args: { look: "thick" },
  play: async ({ canvas }) => {
    const { width, height } = thumbsIn(canvas)[0].getBoundingClientRect();
    await expect(width).toBeGreaterThan(height);
  },
};

export const Thin: Story = {
  args: { look: "thin", marks: quarters },
  play: async ({ canvas }) => {
    const { width, height } = thumbsIn(canvas)[0].getBoundingClientRect();
    await expect(width).toBe(height);
  },
};

export const ThinInEverySize: Story = {
  args: { thumbFromLabel: undefined, thumbToLabel: undefined },
  render: (args) => (
    <Stack>
      <For each={sizes}>
        {(size) => <RangeSlider {...args} look="thin" thumbLabel={size} size={size} />}
      </For>
    </Stack>
  ),
};

export const ThinInEveryVariant: Story = {
  args: { thumbFromLabel: undefined, thumbToLabel: undefined },
  render: (args) => (
    <Stack>
      <For each={["default", "filled", "white"] as const}>
        {(variant) => <RangeSlider {...args} look="thin" thumbLabel={variant} variant={variant} />}
      </For>
    </Stack>
  ),
};

export const LightContrast: Story = {
  args: { color: "yellow", variant: "filled", autoContrast: false, thumbChildren: ["‹", "›"] },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("›")).color).toBe("rgb(255, 255, 255)");
  },
};

export const DarkContrast: Story = {
  args: { color: "yellow", variant: "filled", autoContrast: true, thumbChildren: "♪" },
  play: async ({ canvas }) => {
    const [lower] = canvas.getAllByText("♪");
    await expect(getComputedStyle(lower as HTMLElement).color).not.toBe("rgb(255, 255, 255)");
  },
};

export const LargeSquareThumbs: Story = { args: { size: "xs", thumbSize: 28, radius: 0 } };

export const PropsOfTheParts: Story = {
  args: {
    name: "price",
    thumbProps: (index: 0 | 1) => ({ title: index === 0 ? "Cheapest" : "Dearest" }),
    hiddenInputProps: { form: "settings" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle("Dearest")).toBe(thumbsIn(canvas)[1]);
    const inputs = [...(rootIn(canvas)?.querySelectorAll("input") ?? [])];
    await expect(inputs.map((input) => input.name)).toEqual(["price_from", "price_to"]);
  },
};

export const NamedByItsWrapper: Story = {
  args: { thumbFromLabel: undefined, thumbToLabel: undefined },
  render: (args) => (
    <Input.Wrapper label="Price" description="Per night">
      <RangeSlider {...args} />
    </Input.Wrapper>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("slider", { name: "Price" })).toHaveLength(2);
  },
};
