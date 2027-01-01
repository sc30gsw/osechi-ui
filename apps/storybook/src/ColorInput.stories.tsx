import { ColorInput, Stack, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const swatches = ["#2e2e2e", "#868e96", "#fa5252", "#e64980", "#be4bdb", "#228be6", "#40c057"];

const fieldIn = (canvas: Canvas) => canvas.getByRole("textbox");
const dropdown = () =>
  [...document.querySelectorAll<HTMLElement>(".osechi-ColorInput-dropdown")].find((one) =>
    one.checkVisibility(),
  );
const swatchOf = (color: string) =>
  document.querySelector<HTMLElement>(`.osechi-ColorInput-swatch[aria-label="${color}"]`);

const open = async (canvas: Canvas) => {
  await userEvent.click(fieldIn(canvas));
  await waitFor(() => expect(dropdown()).toBeDefined());
};

const pressSwatch = async (color: string) => {
  const swatch = swatchOf(color);
  if (swatch === null) throw new Error(`There is no swatch of ${color}.`);
  await userEvent.click(swatch);
};

/** Give `saturationLabel`, `hueLabel` and, with an opacity, `alphaLabel`: a screen reader reads them out. */
const meta = {
  component: ColorInput,
  argTypes: argTypesOf(ColorInput),
  args: {
    label: "Ink",
    defaultValue: "#228be6",
    saturationLabel: "Shade",
    hueLabel: "Hue",
    alphaLabel: "Opacity",
  },
} satisfies ComponentMeta<typeof ColorInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onChange: fn(), onChangeEnd: fn() },
  play: async ({ args, canvas }) => {
    await open(canvas);
    await userEvent.clear(fieldIn(canvas));
    await userEvent.type(fieldIn(canvas), "#40c057");
    await expect(args.onChange).toHaveBeenLastCalledWith("#40c057");
    await expect(args.onChangeEnd).toHaveBeenLastCalledWith("#40c057");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(dropdown()).toBeUndefined());
  },
};

export const Live: Story = {
  args: { format: "rgba" },
  render: (props) => {
    const [value, setValue] = createSignal("rgba(47, 119, 150, 0.7)");
    return (
      <Stack gap="xs">
        <ColorInput {...props} value={value()} onChange={(next) => setValue(next)} />
        <Text data-testid="text">{value()}</Text>
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.clear(fieldIn(canvas));
    await userEvent.type(fieldIn(canvas), "rgba(0, 0, 0, 1)");
    await expect(canvas.getByTestId("text")).toHaveTextContent("rgba(0, 0, 0, 1)");
  },
};

export const PutRight: Story = {
  args: { description: "A text that is no colour gives way to the last colour" },
  play: async ({ canvas }) => {
    await userEvent.type(fieldIn(canvas), "!");
    await userEvent.tab();
    await waitFor(() => expect(fieldIn(canvas)).toHaveValue("#228be6"));
  },
};

export const LeftAsTyped: Story = {
  args: { fixOnBlur: false },
  play: async ({ canvas }) => {
    await userEvent.type(fieldIn(canvas), "!");
    await userEvent.tab();
    await expect(fieldIn(canvas)).toHaveValue("#228be6!");
  },
};

export const OnlyPicked: Story = {
  args: { disallowInput: true, swatches, swatchesPerRow: 7 },
  play: async ({ canvas }) => {
    await expect(fieldIn(canvas)).toHaveAttribute("readonly");
    await open(canvas);
    await pressSwatch("#40c057");
    await waitFor(() => expect(fieldIn(canvas)).toHaveValue("#40c057"));
  },
};

export const OnlySwatches: Story = {
  args: { withPicker: false, closeOnColorSwatchClick: true, swatches, swatchesPerRow: 7 },
  play: async ({ canvas }) => {
    await open(canvas);
    await pressSwatch("#fa5252");
    await waitFor(() => expect(dropdown()).toBeUndefined());
    await expect(fieldIn(canvas)).toHaveValue("#fa5252");
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true, swatches, swatchesPerRow: 14 },
  play: async ({ canvas }) => {
    await open(canvas);
    await waitFor(() => expect(dropdown()?.offsetWidth).toBe(fieldIn(canvas).offsetWidth));
  },
};

export const Sizes: Story = {
  render: (props) => (
    <Stack>
      <For each={["xs", "sm", "md", "lg", "xl"] as const}>
        {(size) => <ColorInput {...props} size={size} label={size} />}
      </For>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const previews = canvasElement.querySelectorAll(".osechi-ColorInput-colorPreview");
    await expect([...previews].map((one) => one.clientWidth)).toEqual([16, 18, 22, 28, 36]);
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await userEvent.click(fieldIn(canvas));
    await expect(dropdown()).toBeUndefined();
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const WithError: Story = {
  args: { error: "Pick a darker colour" },
  play: async ({ canvas }) => {
    await expect(fieldIn(canvas)).toHaveAttribute("aria-invalid");
  },
};

export const WithoutPreview: Story = { args: { withPreview: false } };

export const WithoutEyeDropper: Story = { args: { withEyeDropper: false } };

export const OwnEyeDropperIcon: Story = { args: { eyeDropperIcon: "+" } };

export const OwnLeftSection: Story = { args: { leftSection: "#" } };

export const OwnRightSection: Story = { args: { rightSection: "ink" } };

export const OwnDropdown: Story = {
  args: { popoverProps: { position: "right-start", withArrow: true } },
  play: async ({ canvas }) => {
    await open(canvas);
    await waitFor(() =>
      expect(document.querySelector(".osechi-Popover-arrow")?.checkVisibility()).toBe(true),
    );
  },
};
