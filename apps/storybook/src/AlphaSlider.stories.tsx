import { AlphaSlider, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { expect, fireEvent, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const sliderIn = (canvas: Canvas) => canvas.getByRole("slider");

const dragTo = async (canvas: Canvas, share: number) => {
  const { left, top, width, height } = sliderIn(canvas).getBoundingClientRect();
  const place = { clientX: left + width * share, clientY: top + height / 2 };
  await fireEvent.mouseDown(sliderIn(canvas), place);
  await waitFor(() => expect(sliderIn(canvas).querySelector("[data-dragging]")).not.toBeNull());
  await fireEvent.mouseUp(document);
};

const meta = {
  component: AlphaSlider,
  argTypes: argTypesOf(AlphaSlider),
  args: { value: 0.6, color: "rgb(29, 78, 216)", "aria-label": "Opacity" },
  decorators: [
    (Story) => (
      <div style={{ padding: "1rem", "max-width": "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies ComponentMeta<typeof AlphaSlider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(sliderIn(canvas)).toHaveAttribute("aria-valuetext", "60%");
  },
};

export const Live: Story = {
  args: { focusable: true },
  render: (props) => {
    const [value, setValue] = createSignal(0.5);
    return <AlphaSlider {...props} value={value()} onChange={(next) => setValue(next)} />;
  },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(sliderIn(canvas)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(sliderIn(canvas)).toHaveAttribute("aria-valuetext", "55%");
    await userEvent.keyboard("{Home}");
    await expect(sliderIn(canvas)).toHaveAttribute("aria-valuetext", "0%");
    await dragTo(canvas, 0.75);
    await waitFor(() => expect(sliderIn(canvas)).toHaveAttribute("aria-valuetext", "75%"));
  },
};

export const Dragged: Story = {
  args: { onChange: fn(), onChangeEnd: fn(), onScrubStart: fn(), onScrubEnd: fn() },
  play: async ({ args, canvas }) => {
    await dragTo(canvas, 0.75);
    await waitFor(() => expect(args.onScrubEnd).toHaveBeenCalledOnce());
    await expect(args.onScrubStart).toHaveBeenCalledOnce();
    await expect(args.onChange).toHaveBeenLastCalledWith(0.75);
    await expect(args.onChangeEnd).toHaveBeenCalledExactlyOnceWith(0.75);
  },
};

export const AnotherColor: Story = { args: { color: "tomato" } };

export const Sizes: Story = {
  render: (props) => (
    <Stack gap="lg">
      <AlphaSlider {...props} aria-label="Extra small" size="xs" />
      <AlphaSlider {...props} aria-label="Small" size="sm" />
      <AlphaSlider {...props} aria-label="Medium" size="md" />
      <AlphaSlider {...props} aria-label="Large" size="lg" />
      <AlphaSlider {...props} aria-label="Extra large" size="xl" />
      <AlphaSlider {...props} aria-label="32 pixels" size={32} />
    </Stack>
  ),
  play: async ({ canvas }) => {
    const heights = canvas.getAllByRole("slider").map((slider) => slider.offsetHeight);
    await expect(heights).toEqual([12, 16, 20, 24, 26, 36]);
  },
};

export const Thick: Story = {
  args: { look: "thick" },
  play: async ({ canvas }) => {
    await expect(sliderIn(canvas)).toHaveAttribute("data-look", "thick");
  },
};

export const Thin: Story = {
  args: { look: "thin" },
  play: async ({ canvas }) => {
    await expect(sliderIn(canvas)).toHaveAttribute("data-look", "thin");
  },
};

export const ThinSizes: Story = {
  render: (props) => (
    <Stack gap="lg">
      <AlphaSlider {...props} look="thin" aria-label="Extra small" size="xs" />
      <AlphaSlider {...props} look="thin" aria-label="Small" size="sm" />
      <AlphaSlider {...props} look="thin" aria-label="Medium" size="md" />
      <AlphaSlider {...props} look="thin" aria-label="Large" size="lg" />
      <AlphaSlider {...props} look="thin" aria-label="Extra large" size="xl" />
      <AlphaSlider {...props} look="thin" aria-label="32 pixels" size={32} />
    </Stack>
  ),
};

export const OutOfTheTabOrder: Story = {
  args: { focusable: false },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(sliderIn(canvas)).not.toHaveFocus();
  },
};
