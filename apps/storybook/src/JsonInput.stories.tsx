import { JsonInput, type JsonInputProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const name = "Settings";

const meta = {
  component: JsonInput,
  argTypes: argTypesOf(JsonInput),
  args: { "aria-label": name, placeholder: "{}" },
} satisfies ComponentMeta<typeof JsonInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = ReturnType<typeof within>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: "Enter an address", success: "Looks good", name });

const fieldStories = fieldStoriesOf();

const notJson = '{ "theme": }';

const written = async (canvas: Canvas, text: string) => {
  await userEvent.click(canvas.getByRole("textbox"));
  await userEvent.paste(text);
  await userEvent.tab();
};

export const Typed: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await written(canvas, "[1]");
    await expect(canvas.getByRole("textbox")).toHaveValue("[1]");
    await expect(args.onChange).toHaveBeenLastCalledWith("[1]");
  },
};

export const NotJson: Story = {
  args: { label: "Settings", validationError: "This is not JSON" },
  play: async ({ canvas }) => {
    await written(canvas, notJson);
    await waitFor(() =>
      expect(canvas.getByRole("textbox")).toHaveAccessibleDescription("This is not JSON"),
    );
  },
};

export const NotJsonWithoutAMessage: Story = {
  args: { defaultValue: notJson, inputSize: "20" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
  },
};

export const HeldByTheApp: Story = {
  args: { value: "[1]" },
  play: async ({ canvas }) => {
    await written(canvas, "2");
    await waitFor(() => expect(canvas.getByRole("textbox")).toHaveValue("[1]"));
  },
};

export const LaidOut: Story = {
  args: { formatOnBlur: true, indentSpaces: 4, autosize: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await written(canvas, "[1]");
    await waitFor(() => expect(canvas.getByRole("textbox")).toHaveValue("[\n    1\n]"));
    await expect(args.onChange).toHaveBeenLastCalledWith("[\n    1\n]");
  },
};

export const NotLaidOut: Story = {
  args: { formatOnBlur: false },
  play: async ({ canvas }) => {
    await written(canvas, "[1]");
    await expect(canvas.getByRole("textbox")).toHaveValue("[1]");
  },
};

export const OwnFormat: Story = {
  args: {
    formatOnBlur: true,
    deserialize: (text) => text.split(","),
    serialize: (value: unknown) => String(value).replaceAll(",", " + "),
  },
  play: async ({ canvas }) => {
    await written(canvas, "a,b");
    await waitFor(() => expect(canvas.getByRole("textbox")).toHaveValue("a + b"));
  },
};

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
  ...input.LoadingOnTheRight,
  play: input.LoadingOnTheRight.play,
};

export const LoadingOnTheLeft: Story = {
  ...input.LoadingOnTheLeft,
  play: input.LoadingOnTheLeft.play,
};

export const NotLoading: Story = { ...input.NotLoading, play: input.NotLoading.play };

export const Sections: Story = {
  args: {
    leftSection: "L",
    leftSectionWidth: 40,
    rightSection: "R",
    rightSectionWidth: 40,
    bottomSection: "B",
    size: "lg",
    radius: "xs",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("L")).toBeInTheDocument();
    await expect(canvas.getByText("R")).toBeInTheDocument();
    await expect(canvas.getByText("B")).toBeInTheDocument();
  },
};

export const BottomSection: Story = {
  args: {
    bottomSection: "0/500",
    bottomSectionProps: { title: "The characters used" },
    minRows: 2,
    autosize: true,
  },
  play: async ({ canvas }) => {
    const area = canvas.getByRole("textbox").getBoundingClientRect();
    const section = canvas.getByTitle("The characters used").getBoundingClientRect();
    await expect(section.bottom).toBeLessThan(area.bottom);
  },
};

export const Autosize: Story = {
  args: { autosize: true, minRows: 2, maxRows: 4, defaultValue: "[\n1,\n2,\n3,\n4,\n5\n]" },
  play: async ({ canvas }) => {
    const area = canvas.getByRole("textbox");
    await expect(area.scrollHeight).toBeGreaterThan(area.clientHeight);
    await expect(area.clientHeight).toBeGreaterThan(80);
  },
};

export const FixedHeight: Story = {
  args: { autosize: false, rows: 2, defaultValue: "[\n1,\n2,\n3\n]" },
  play: async ({ canvas }) => {
    const area = canvas.getByRole("textbox");
    await expect(area.scrollHeight).toBeGreaterThan(area.clientHeight);
  },
};

const resized = (resize: NonNullable<JsonInputProps["resize"]>) => ({
  tags: ["play-fn"],
  args: { resize },
  play: async ({ canvas }: Parameters<NonNullable<Story["play"]>>[0]) => {
    const area = canvas.getByRole("textbox");
    await expect(area.style.getPropertyValue("--input-resize")).toBe(resize);
  },
});

export const ResizeMozInitial: Story = {
  ...resized("-moz-initial"),
  play: resized("-moz-initial").play,
};
export const ResizeBlock: Story = {
  ...resized("block"),
  play: resized("block").play,
};
export const ResizeBoth: Story = {
  ...resized("both"),
  play: resized("both").play,
};
export const ResizeHorizontal: Story = {
  ...resized("horizontal"),
  play: resized("horizontal").play,
};
export const ResizeInherit: Story = {
  ...resized("inherit"),
  play: resized("inherit").play,
};
export const ResizeInitial: Story = {
  ...resized("initial"),
  play: resized("initial").play,
};
export const ResizeInline: Story = {
  ...resized("inline"),
  play: resized("inline").play,
};
export const ResizeNone: Story = {
  ...resized("none"),
  play: resized("none").play,
};
export const ResizeRevert: Story = {
  ...resized("revert"),
  play: resized("revert").play,
};
export const ResizeRevertLayer: Story = {
  ...resized("revert-layer"),
  play: resized("revert-layer").play,
};
export const ResizeUnset: Story = {
  ...resized("unset"),
  play: resized("unset").play,
};
export const ResizeVertical: Story = {
  ...resized("vertical"),
  play: resized("vertical").play,
};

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

export const Pointer: Story = { ...input.Pointer, play: input.Pointer.play };

export const NotPointer: Story = { ...input.NotPointer, play: input.NotPointer.play };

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
    await expect(canvas.getByTestId("container")).toContainElement(canvas.getByLabelText(name));
  },
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...pointerEventsOf("left", "-moz-initial", name),
  play: pointerEventsOf("left", "-moz-initial", name).play,
};
export const LeftSectionAll: Story = {
  ...pointerEventsOf("left", "all", name),
  play: pointerEventsOf("left", "all", name).play,
};
export const LeftSectionAuto: Story = {
  ...pointerEventsOf("left", "auto", name),
  play: pointerEventsOf("left", "auto", name).play,
};
export const LeftSectionFill: Story = {
  ...pointerEventsOf("left", "fill", name),
  play: pointerEventsOf("left", "fill", name).play,
};
export const LeftSectionInherit: Story = {
  ...pointerEventsOf("left", "inherit", name),
  play: pointerEventsOf("left", "inherit", name).play,
};
export const LeftSectionInitial: Story = {
  ...pointerEventsOf("left", "initial", name),
  play: pointerEventsOf("left", "initial", name).play,
};
export const LeftSectionNone: Story = {
  ...pointerEventsOf("left", "none", name),
  play: pointerEventsOf("left", "none", name).play,
};
export const LeftSectionPainted: Story = {
  ...pointerEventsOf("left", "painted", name),
  play: pointerEventsOf("left", "painted", name).play,
};
export const LeftSectionRevert: Story = {
  ...pointerEventsOf("left", "revert", name),
  play: pointerEventsOf("left", "revert", name).play,
};
export const LeftSectionRevertLayer: Story = {
  ...pointerEventsOf("left", "revert-layer", name),
  play: pointerEventsOf("left", "revert-layer", name).play,
};
export const LeftSectionStroke: Story = {
  ...pointerEventsOf("left", "stroke", name),
  play: pointerEventsOf("left", "stroke", name).play,
};
export const LeftSectionUnset: Story = {
  ...pointerEventsOf("left", "unset", name),
  play: pointerEventsOf("left", "unset", name).play,
};
export const LeftSectionVisible: Story = {
  ...pointerEventsOf("left", "visible", name),
  play: pointerEventsOf("left", "visible", name).play,
};
export const LeftSectionVisibleFill: Story = {
  ...pointerEventsOf("left", "visibleFill", name),
  play: pointerEventsOf("left", "visibleFill", name).play,
};
export const LeftSectionVisiblePainted: Story = {
  ...pointerEventsOf("left", "visiblePainted", name),
  play: pointerEventsOf("left", "visiblePainted", name).play,
};
export const LeftSectionVisibleStroke: Story = {
  ...pointerEventsOf("left", "visibleStroke", name),
  play: pointerEventsOf("left", "visibleStroke", name).play,
};
export const RightSectionMozInitial: Story = {
  ...pointerEventsOf("right", "-moz-initial", name),
  play: pointerEventsOf("right", "-moz-initial", name).play,
};
export const RightSectionAll: Story = {
  ...pointerEventsOf("right", "all", name),
  play: pointerEventsOf("right", "all", name).play,
};
export const RightSectionAuto: Story = {
  ...pointerEventsOf("right", "auto", name),
  play: pointerEventsOf("right", "auto", name).play,
};
export const RightSectionFill: Story = {
  ...pointerEventsOf("right", "fill", name),
  play: pointerEventsOf("right", "fill", name).play,
};
export const RightSectionInherit: Story = {
  ...pointerEventsOf("right", "inherit", name),
  play: pointerEventsOf("right", "inherit", name).play,
};
export const RightSectionInitial: Story = {
  ...pointerEventsOf("right", "initial", name),
  play: pointerEventsOf("right", "initial", name).play,
};
export const RightSectionNone: Story = {
  ...pointerEventsOf("right", "none", name),
  play: pointerEventsOf("right", "none", name).play,
};
export const RightSectionPainted: Story = {
  ...pointerEventsOf("right", "painted", name),
  play: pointerEventsOf("right", "painted", name).play,
};
export const RightSectionRevert: Story = {
  ...pointerEventsOf("right", "revert", name),
  play: pointerEventsOf("right", "revert", name).play,
};
export const RightSectionRevertLayer: Story = {
  ...pointerEventsOf("right", "revert-layer", name),
  play: pointerEventsOf("right", "revert-layer", name).play,
};
export const RightSectionStroke: Story = {
  ...pointerEventsOf("right", "stroke", name),
  play: pointerEventsOf("right", "stroke", name).play,
};
export const RightSectionUnset: Story = {
  ...pointerEventsOf("right", "unset", name),
  play: pointerEventsOf("right", "unset", name).play,
};
export const RightSectionVisible: Story = {
  ...pointerEventsOf("right", "visible", name),
  play: pointerEventsOf("right", "visible", name).play,
};
export const RightSectionVisibleFill: Story = {
  ...pointerEventsOf("right", "visibleFill", name),
  play: pointerEventsOf("right", "visibleFill", name).play,
};
export const RightSectionVisiblePainted: Story = {
  ...pointerEventsOf("right", "visiblePainted", name),
  play: pointerEventsOf("right", "visiblePainted", name).play,
};
export const RightSectionVisibleStroke: Story = {
  ...pointerEventsOf("right", "visibleStroke", name),
  play: pointerEventsOf("right", "visibleStroke", name).play,
};

export const BottomSectionMozInitial: Story = {
  ...pointerEventsOf("bottom", "-moz-initial", name),
  play: pointerEventsOf("bottom", "-moz-initial", name).play,
};
export const BottomSectionAll: Story = {
  ...pointerEventsOf("bottom", "all", name),
  play: pointerEventsOf("bottom", "all", name).play,
};
export const BottomSectionAuto: Story = {
  ...pointerEventsOf("bottom", "auto", name),
  play: pointerEventsOf("bottom", "auto", name).play,
};
export const BottomSectionFill: Story = {
  ...pointerEventsOf("bottom", "fill", name),
  play: pointerEventsOf("bottom", "fill", name).play,
};
export const BottomSectionInherit: Story = {
  ...pointerEventsOf("bottom", "inherit", name),
  play: pointerEventsOf("bottom", "inherit", name).play,
};
export const BottomSectionInitial: Story = {
  ...pointerEventsOf("bottom", "initial", name),
  play: pointerEventsOf("bottom", "initial", name).play,
};
export const BottomSectionNone: Story = {
  ...pointerEventsOf("bottom", "none", name),
  play: pointerEventsOf("bottom", "none", name).play,
};
export const BottomSectionPainted: Story = {
  ...pointerEventsOf("bottom", "painted", name),
  play: pointerEventsOf("bottom", "painted", name).play,
};
export const BottomSectionRevert: Story = {
  ...pointerEventsOf("bottom", "revert", name),
  play: pointerEventsOf("bottom", "revert", name).play,
};
export const BottomSectionRevertLayer: Story = {
  ...pointerEventsOf("bottom", "revert-layer", name),
  play: pointerEventsOf("bottom", "revert-layer", name).play,
};
export const BottomSectionStroke: Story = {
  ...pointerEventsOf("bottom", "stroke", name),
  play: pointerEventsOf("bottom", "stroke", name).play,
};
export const BottomSectionUnset: Story = {
  ...pointerEventsOf("bottom", "unset", name),
  play: pointerEventsOf("bottom", "unset", name).play,
};
export const BottomSectionVisible: Story = {
  ...pointerEventsOf("bottom", "visible", name),
  play: pointerEventsOf("bottom", "visible", name).play,
};
export const BottomSectionVisibleFill: Story = {
  ...pointerEventsOf("bottom", "visibleFill", name),
  play: pointerEventsOf("bottom", "visibleFill", name).play,
};
export const BottomSectionVisiblePainted: Story = {
  ...pointerEventsOf("bottom", "visiblePainted", name),
  play: pointerEventsOf("bottom", "visiblePainted", name).play,
};
export const BottomSectionVisibleStroke: Story = {
  ...pointerEventsOf("bottom", "visibleStroke", name),
  play: pointerEventsOf("bottom", "visibleStroke", name).play,
};
