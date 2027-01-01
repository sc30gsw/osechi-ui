import { ColorInput, type ColorInputProps, Stack, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { expect, fireEvent, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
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

const sliders = () => dropdown()?.querySelectorAll('[role="slider"]') ?? [];
const previewIn = (canvasElement: HTMLElement) =>
  canvasElement.querySelector(".osechi-ColorInput-colorPreview");
const eyeDropperIn = (canvas: Canvas) => canvas.queryByRole("button", { name: /eye dropper/ });
const canPickFromTheScreen = () => "EyeDropper" in window;
const sideOfTheLoader = (canvasElement: HTMLElement) =>
  canvasElement.querySelector(".osechi-Loader-root")?.closest("[data-position]");

function pickedAs(format: NonNullable<ColorInputProps["format"]>, text: string) {
  return {
    args: { format, defaultValue: "#ff0000" },
    play: async ({ canvas }: { readonly canvas: Canvas }) => {
      await open(canvas);
      const area = sliders()[0] as HTMLElement;
      const { left, top, width } = area.getBoundingClientRect();
      await fireEvent.mouseDown(area, { clientX: left + width / 2, clientY: top });
      await waitFor(() => expect(area.querySelector("[data-dragging]")).not.toBeNull());
      await fireEvent.mouseUp(document);
      await waitFor(() => expect(fieldIn(canvas)).toHaveValue(text));
    },
  };
}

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
  args: { onChange: fn(), onChangeEnd: fn(), disallowInput: false },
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
  args: {
    description: "A text that is no colour gives way to the last colour",
    fixOnBlur: true,
  },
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
    await expect(sliders()).toHaveLength(0);
    await pressSwatch("#fa5252");
    await waitFor(() => expect(dropdown()).toBeUndefined());
    await expect(fieldIn(canvas)).toHaveValue("#fa5252");
  },
};

export const StaysOpenAfterASwatch: Story = {
  args: {
    withPicker: true,
    closeOnColorSwatchClick: false,
    fullWidth: false,
    swatches,
    popoverProps: { transitionProps: { duration: 0 } },
  },
  play: async ({ canvas }) => {
    await open(canvas);
    await expect(sliders()).toHaveLength(2);
    await expect(dropdown()?.offsetWidth).toBeLessThan(fieldIn(canvas).offsetWidth);
    await pressSwatch("#fa5252");
    await waitFor(() => expect(fieldIn(canvas)).toHaveValue("#fa5252"));
    await expect(dropdown()).toBeDefined();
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

export const NotReadOnly: Story = {
  args: { readOnly: false },
  play: async ({ canvas }) => {
    await open(canvas);
    await expect(fieldIn(canvas)).not.toHaveAttribute("readonly");
  },
};

export const WithPreview: Story = {
  args: { withPreview: true },
  play: async ({ canvasElement }) => {
    await expect(previewIn(canvasElement)).not.toBeNull();
  },
};

export const WithoutPreview: Story = {
  args: { withPreview: false },
  play: async ({ canvasElement }) => {
    await expect(previewIn(canvasElement)).toBeNull();
  },
};

export const WithEyeDropper: Story = {
  args: { withEyeDropper: true },
  play: async ({ canvas }) => {
    await waitFor(() => expect(eyeDropperIn(canvas) !== null).toBe(canPickFromTheScreen()));
  },
};

export const WithoutEyeDropper: Story = {
  args: { withEyeDropper: false },
  play: async ({ canvas }) => {
    await expect(eyeDropperIn(canvas)).toBeNull();
  },
};

export const OwnEyeDropperIcon: Story = {
  args: { eyeDropperIcon: "+", eyeDropperButtonProps: { title: "Pick from the screen" } },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.queryByTitle("Pick from the screen") !== null).toBe(canPickFromTheScreen()),
    );
  },
};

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

export const Hex: Story = {
  ...pickedAs("hex", "#ff8080"),
  play: pickedAs("hex", "#ff8080").play,
};

export const HexWithOpacity: Story = {
  ...pickedAs("hexa", "#ff8080ff"),
  play: pickedAs("hexa", "#ff8080ff").play,
};

export const Rgb: Story = {
  ...pickedAs("rgb", "rgb(255, 128, 128)"),
  play: pickedAs("rgb", "rgb(255, 128, 128)").play,
};

export const Rgba: Story = {
  ...pickedAs("rgba", "rgba(255, 128, 128, 1)"),
  play: pickedAs("rgba", "rgba(255, 128, 128, 1)").play,
};

export const Hsl: Story = {
  ...pickedAs("hsl", "hsl(0, 100%, 75%)"),
  play: pickedAs("hsl", "hsl(0, 100%, 75%)").play,
};

export const Hsla: Story = {
  ...pickedAs("hsla", "hsla(0, 100%, 75%, 1)"),
  play: pickedAs("hsla", "hsla(0, 100%, 75%, 1)").play,
};

const input = inputStories({
  error: "Pick a darker colour",
  success: "Looks good",
  name: "Ink",
});

const fieldStories = fieldStoriesOf();

export const Disabled: Story = { ...input.Disabled, play: input.Disabled.play };

export const Enabled: Story = { ...input.Enabled, play: input.Enabled.play };

export const Labelled: Story = { ...fieldStories.Labelled, play: fieldStories.Labelled.play };

export const WithError: Story = { ...fieldStories.WithError, play: fieldStories.WithError.play };

export const WithSuccess: Story = {
  ...fieldStories.WithSuccess,
  play: fieldStories.WithSuccess.play,
};

export const Required: Story = { ...fieldStories.Required, play: fieldStories.Required.play };

export const NotRequired: Story = {
  ...fieldStories.NotRequired,
  play: fieldStories.NotRequired.play,
};

export const WithAsterisk: Story = {
  ...fieldStories.WithAsterisk,
  play: fieldStories.WithAsterisk.play,
};

export const WithoutAsterisk: Story = {
  ...fieldStories.WithoutAsterisk,
  play: fieldStories.WithoutAsterisk.play,
};

export const LabelElement: Story = {
  ...fieldStories.LabelElement,
  play: fieldStories.LabelElement.play,
};

export const LabelAsDiv: Story = { ...fieldStories.LabelAsDiv, play: fieldStories.LabelAsDiv.play };

export const DefaultVariant: Story = { ...input.DefaultVariant, play: input.DefaultVariant.play };

export const FilledVariant: Story = { ...input.FilledVariant, play: input.FilledVariant.play };

export const UnstyledVariant: Story = {
  ...input.UnstyledVariant,
  play: input.UnstyledVariant.play,
};

export const LoadingOnTheRight: Story = {
  args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
  play: async ({ canvasElement }) => {
    await expect(sideOfTheLoader(canvasElement)).toHaveAttribute("data-position", "right");
  },
};

export const LoadingOnTheLeft: Story = {
  args: { loading: true, loadingPosition: "left" },
  play: async ({ canvasElement }) => {
    await expect(sideOfTheLoader(canvasElement)).toHaveAttribute("data-position", "left");
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".osechi-Loader-root")).toBeNull();
  },
};

export const Sections: Story = { ...input.Sections, play: input.Sections.play };

export const PropsOfTheSectionsAndTheRoot: Story = {
  ...input.PropsOfTheSectionsAndTheRoot,
  play: input.PropsOfTheSectionsAndTheRoot.play,
};

export const PropsOfTheLabelAndTheDescription: Story = {
  ...fieldStories.PropsOfTheLabelAndTheDescription,
  play: fieldStories.PropsOfTheLabelAndTheDescription.play,
};

export const PropsOfTheError: Story = {
  ...fieldStories.PropsOfTheError,
  play: fieldStories.PropsOfTheError.play,
};

export const PropsOfTheSuccess: Story = {
  ...fieldStories.PropsOfTheSuccess,
  play: fieldStories.PropsOfTheSuccess.play,
};

export const Multiline: Story = { ...input.Multiline, play: input.Multiline.play };

export const SingleLine: Story = { ...input.SingleLine, play: input.SingleLine.play };

export const WithAria: Story = { ...fieldStories.WithAria, play: fieldStories.WithAria.play };

export const WithoutAria: Story = {
  ...fieldStories.WithoutAria,
  play: fieldStories.WithoutAria.play,
};

export const WithErrorStyles: Story = {
  ...input.WithErrorStyles,
  play: input.WithErrorStyles.play,
};

export const WithoutErrorStyles: Story = {
  ...input.WithoutErrorStyles,
  play: input.WithoutErrorStyles.play,
};

export const WithSuccessStyles: Story = {
  ...input.WithSuccessStyles,
  play: input.WithSuccessStyles.play,
};

export const WithoutSuccessStyles: Story = {
  ...input.WithoutSuccessStyles,
  play: input.WithoutSuccessStyles.play,
};

export const InWrapperOrder: Story = {
  ...fieldStories.InWrapperOrder,
  play: fieldStories.InWrapperOrder.play,
};

export const InAContainer: Story = {
  args: { inputContainer: (field) => <div data-testid="container">{field}</div> },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("container")).toContainElement(fieldIn(canvas));
  },
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...pointerEventsOf("left", "-moz-initial", "Ink"),
  play: pointerEventsOf("left", "-moz-initial", "Ink").play,
};
export const LeftSectionAll: Story = {
  ...pointerEventsOf("left", "all", "Ink"),
  play: pointerEventsOf("left", "all", "Ink").play,
};
export const LeftSectionAuto: Story = {
  ...pointerEventsOf("left", "auto", "Ink"),
  play: pointerEventsOf("left", "auto", "Ink").play,
};
export const LeftSectionFill: Story = {
  ...pointerEventsOf("left", "fill", "Ink"),
  play: pointerEventsOf("left", "fill", "Ink").play,
};
export const LeftSectionInherit: Story = {
  ...pointerEventsOf("left", "inherit", "Ink"),
  play: pointerEventsOf("left", "inherit", "Ink").play,
};
export const LeftSectionInitial: Story = {
  ...pointerEventsOf("left", "initial", "Ink"),
  play: pointerEventsOf("left", "initial", "Ink").play,
};
export const LeftSectionNone: Story = {
  ...pointerEventsOf("left", "none", "Ink"),
  play: pointerEventsOf("left", "none", "Ink").play,
};
export const LeftSectionPainted: Story = {
  ...pointerEventsOf("left", "painted", "Ink"),
  play: pointerEventsOf("left", "painted", "Ink").play,
};
export const LeftSectionRevert: Story = {
  ...pointerEventsOf("left", "revert", "Ink"),
  play: pointerEventsOf("left", "revert", "Ink").play,
};
export const LeftSectionRevertLayer: Story = {
  ...pointerEventsOf("left", "revert-layer", "Ink"),
  play: pointerEventsOf("left", "revert-layer", "Ink").play,
};
export const LeftSectionStroke: Story = {
  ...pointerEventsOf("left", "stroke", "Ink"),
  play: pointerEventsOf("left", "stroke", "Ink").play,
};
export const LeftSectionUnset: Story = {
  ...pointerEventsOf("left", "unset", "Ink"),
  play: pointerEventsOf("left", "unset", "Ink").play,
};
export const LeftSectionVisible: Story = {
  ...pointerEventsOf("left", "visible", "Ink"),
  play: pointerEventsOf("left", "visible", "Ink").play,
};
export const LeftSectionVisibleFill: Story = {
  ...pointerEventsOf("left", "visibleFill", "Ink"),
  play: pointerEventsOf("left", "visibleFill", "Ink").play,
};
export const LeftSectionVisiblePainted: Story = {
  ...pointerEventsOf("left", "visiblePainted", "Ink"),
  play: pointerEventsOf("left", "visiblePainted", "Ink").play,
};
export const LeftSectionVisibleStroke: Story = {
  ...pointerEventsOf("left", "visibleStroke", "Ink"),
  play: pointerEventsOf("left", "visibleStroke", "Ink").play,
};
export const RightSectionMozInitial: Story = {
  ...pointerEventsOf("right", "-moz-initial", "Ink"),
  play: pointerEventsOf("right", "-moz-initial", "Ink").play,
};
export const RightSectionAll: Story = {
  ...pointerEventsOf("right", "all", "Ink"),
  play: pointerEventsOf("right", "all", "Ink").play,
};
export const RightSectionAuto: Story = {
  ...pointerEventsOf("right", "auto", "Ink"),
  play: pointerEventsOf("right", "auto", "Ink").play,
};
export const RightSectionFill: Story = {
  ...pointerEventsOf("right", "fill", "Ink"),
  play: pointerEventsOf("right", "fill", "Ink").play,
};
export const RightSectionInherit: Story = {
  ...pointerEventsOf("right", "inherit", "Ink"),
  play: pointerEventsOf("right", "inherit", "Ink").play,
};
export const RightSectionInitial: Story = {
  ...pointerEventsOf("right", "initial", "Ink"),
  play: pointerEventsOf("right", "initial", "Ink").play,
};
export const RightSectionNone: Story = {
  ...pointerEventsOf("right", "none", "Ink"),
  play: pointerEventsOf("right", "none", "Ink").play,
};
export const RightSectionPainted: Story = {
  ...pointerEventsOf("right", "painted", "Ink"),
  play: pointerEventsOf("right", "painted", "Ink").play,
};
export const RightSectionRevert: Story = {
  ...pointerEventsOf("right", "revert", "Ink"),
  play: pointerEventsOf("right", "revert", "Ink").play,
};
export const RightSectionRevertLayer: Story = {
  ...pointerEventsOf("right", "revert-layer", "Ink"),
  play: pointerEventsOf("right", "revert-layer", "Ink").play,
};
export const RightSectionStroke: Story = {
  ...pointerEventsOf("right", "stroke", "Ink"),
  play: pointerEventsOf("right", "stroke", "Ink").play,
};
export const RightSectionUnset: Story = {
  ...pointerEventsOf("right", "unset", "Ink"),
  play: pointerEventsOf("right", "unset", "Ink").play,
};
export const RightSectionVisible: Story = {
  ...pointerEventsOf("right", "visible", "Ink"),
  play: pointerEventsOf("right", "visible", "Ink").play,
};
export const RightSectionVisibleFill: Story = {
  ...pointerEventsOf("right", "visibleFill", "Ink"),
  play: pointerEventsOf("right", "visibleFill", "Ink").play,
};
export const RightSectionVisiblePainted: Story = {
  ...pointerEventsOf("right", "visiblePainted", "Ink"),
  play: pointerEventsOf("right", "visiblePainted", "Ink").play,
};
export const RightSectionVisibleStroke: Story = {
  ...pointerEventsOf("right", "visibleStroke", "Ink"),
  play: pointerEventsOf("right", "visibleStroke", "Ink").play,
};
