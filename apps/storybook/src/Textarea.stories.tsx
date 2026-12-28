import { Textarea, type TextareaProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import { fieldStoriesOf, inAContainer, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Textarea,
  argTypes: argTypesOf(Textarea),
  args: { "aria-label": "Email", placeholder: "Write the email" },
} satisfies ComponentMeta<typeof Textarea>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: "Enter an address", success: "Looks good" });

const fieldStories = fieldStoriesOf();

export const Typed: Story = { ...input.Typed, play: input.Typed.play };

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

const lines = (count: number) =>
  Array.from({ length: count }, (_, at) => `Line ${at + 1}`).join("\n");

const heightOf = (element: Element) => element.getBoundingClientRect().height;

const lineHeightOf = (element: Element) => Number.parseFloat(getComputedStyle(element).lineHeight);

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
  args: { autosize: true, onInput: fn() },
  play: async ({ args, canvas }) => {
    const area = canvas.getByRole("textbox");
    const before = heightOf(area);
    await userEvent.type(area, "One{Enter}Two{Enter}Three");
    await expect(heightOf(area)).toBeGreaterThan(before);
    await expect(args.onInput).toHaveBeenCalled();
  },
};

export const FixedHeight: Story = {
  args: { autosize: false, rows: 3, defaultValue: lines(6) },
  play: async ({ canvas }) => {
    const area = canvas.getByRole("textbox");
    await expect(area.scrollHeight).toBeGreaterThan(area.clientHeight);
  },
};

export const AtLeastThreeRows: Story = {
  args: { autosize: true, minRows: 3 },
  play: async ({ canvas }) => {
    const area = canvas.getByRole("textbox");
    await expect(heightOf(area)).toBeGreaterThanOrEqual(3 * lineHeightOf(area));
  },
};

export const AtMostFourRows: Story = {
  args: { autosize: true, maxRows: 4, defaultValue: lines(8) },
  play: async ({ canvas }) => {
    const area = canvas.getByRole("textbox");
    await expect(heightOf(area)).toBeLessThan(6 * lineHeightOf(area));
    await expect(area.scrollHeight).toBeGreaterThan(area.clientHeight);
  },
};

export const StartsWithItsChildren: Story = {
  args: { children: "Written before", inputSize: "20" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveValue("Written before");
  },
};

const resized = (resize: NonNullable<TextareaProps["resize"]>) => ({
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
  play: inAContainer,
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...pointerEventsOf("left", "-moz-initial"),
  play: pointerEventsOf("left", "-moz-initial").play,
};
export const LeftSectionAll: Story = {
  ...pointerEventsOf("left", "all"),
  play: pointerEventsOf("left", "all").play,
};
export const LeftSectionAuto: Story = {
  ...pointerEventsOf("left", "auto"),
  play: pointerEventsOf("left", "auto").play,
};
export const LeftSectionFill: Story = {
  ...pointerEventsOf("left", "fill"),
  play: pointerEventsOf("left", "fill").play,
};
export const LeftSectionInherit: Story = {
  ...pointerEventsOf("left", "inherit"),
  play: pointerEventsOf("left", "inherit").play,
};
export const LeftSectionInitial: Story = {
  ...pointerEventsOf("left", "initial"),
  play: pointerEventsOf("left", "initial").play,
};
export const LeftSectionNone: Story = {
  ...pointerEventsOf("left", "none"),
  play: pointerEventsOf("left", "none").play,
};
export const LeftSectionPainted: Story = {
  ...pointerEventsOf("left", "painted"),
  play: pointerEventsOf("left", "painted").play,
};
export const LeftSectionRevert: Story = {
  ...pointerEventsOf("left", "revert"),
  play: pointerEventsOf("left", "revert").play,
};
export const LeftSectionRevertLayer: Story = {
  ...pointerEventsOf("left", "revert-layer"),
  play: pointerEventsOf("left", "revert-layer").play,
};
export const LeftSectionStroke: Story = {
  ...pointerEventsOf("left", "stroke"),
  play: pointerEventsOf("left", "stroke").play,
};
export const LeftSectionUnset: Story = {
  ...pointerEventsOf("left", "unset"),
  play: pointerEventsOf("left", "unset").play,
};
export const LeftSectionVisible: Story = {
  ...pointerEventsOf("left", "visible"),
  play: pointerEventsOf("left", "visible").play,
};
export const LeftSectionVisibleFill: Story = {
  ...pointerEventsOf("left", "visibleFill"),
  play: pointerEventsOf("left", "visibleFill").play,
};
export const LeftSectionVisiblePainted: Story = {
  ...pointerEventsOf("left", "visiblePainted"),
  play: pointerEventsOf("left", "visiblePainted").play,
};
export const LeftSectionVisibleStroke: Story = {
  ...pointerEventsOf("left", "visibleStroke"),
  play: pointerEventsOf("left", "visibleStroke").play,
};
export const RightSectionMozInitial: Story = {
  ...pointerEventsOf("right", "-moz-initial"),
  play: pointerEventsOf("right", "-moz-initial").play,
};
export const RightSectionAll: Story = {
  ...pointerEventsOf("right", "all"),
  play: pointerEventsOf("right", "all").play,
};
export const RightSectionAuto: Story = {
  ...pointerEventsOf("right", "auto"),
  play: pointerEventsOf("right", "auto").play,
};
export const RightSectionFill: Story = {
  ...pointerEventsOf("right", "fill"),
  play: pointerEventsOf("right", "fill").play,
};
export const RightSectionInherit: Story = {
  ...pointerEventsOf("right", "inherit"),
  play: pointerEventsOf("right", "inherit").play,
};
export const RightSectionInitial: Story = {
  ...pointerEventsOf("right", "initial"),
  play: pointerEventsOf("right", "initial").play,
};
export const RightSectionNone: Story = {
  ...pointerEventsOf("right", "none"),
  play: pointerEventsOf("right", "none").play,
};
export const RightSectionPainted: Story = {
  ...pointerEventsOf("right", "painted"),
  play: pointerEventsOf("right", "painted").play,
};
export const RightSectionRevert: Story = {
  ...pointerEventsOf("right", "revert"),
  play: pointerEventsOf("right", "revert").play,
};
export const RightSectionRevertLayer: Story = {
  ...pointerEventsOf("right", "revert-layer"),
  play: pointerEventsOf("right", "revert-layer").play,
};
export const RightSectionStroke: Story = {
  ...pointerEventsOf("right", "stroke"),
  play: pointerEventsOf("right", "stroke").play,
};
export const RightSectionUnset: Story = {
  ...pointerEventsOf("right", "unset"),
  play: pointerEventsOf("right", "unset").play,
};
export const RightSectionVisible: Story = {
  ...pointerEventsOf("right", "visible"),
  play: pointerEventsOf("right", "visible").play,
};
export const RightSectionVisibleFill: Story = {
  ...pointerEventsOf("right", "visibleFill"),
  play: pointerEventsOf("right", "visibleFill").play,
};
export const RightSectionVisiblePainted: Story = {
  ...pointerEventsOf("right", "visiblePainted"),
  play: pointerEventsOf("right", "visiblePainted").play,
};
export const RightSectionVisibleStroke: Story = {
  ...pointerEventsOf("right", "visibleStroke"),
  play: pointerEventsOf("right", "visibleStroke").play,
};

export const BottomSectionMozInitial: Story = {
  ...pointerEventsOf("bottom", "-moz-initial"),
  play: pointerEventsOf("bottom", "-moz-initial").play,
};
export const BottomSectionAll: Story = {
  ...pointerEventsOf("bottom", "all"),
  play: pointerEventsOf("bottom", "all").play,
};
export const BottomSectionAuto: Story = {
  ...pointerEventsOf("bottom", "auto"),
  play: pointerEventsOf("bottom", "auto").play,
};
export const BottomSectionFill: Story = {
  ...pointerEventsOf("bottom", "fill"),
  play: pointerEventsOf("bottom", "fill").play,
};
export const BottomSectionInherit: Story = {
  ...pointerEventsOf("bottom", "inherit"),
  play: pointerEventsOf("bottom", "inherit").play,
};
export const BottomSectionInitial: Story = {
  ...pointerEventsOf("bottom", "initial"),
  play: pointerEventsOf("bottom", "initial").play,
};
export const BottomSectionNone: Story = {
  ...pointerEventsOf("bottom", "none"),
  play: pointerEventsOf("bottom", "none").play,
};
export const BottomSectionPainted: Story = {
  ...pointerEventsOf("bottom", "painted"),
  play: pointerEventsOf("bottom", "painted").play,
};
export const BottomSectionRevert: Story = {
  ...pointerEventsOf("bottom", "revert"),
  play: pointerEventsOf("bottom", "revert").play,
};
export const BottomSectionRevertLayer: Story = {
  ...pointerEventsOf("bottom", "revert-layer"),
  play: pointerEventsOf("bottom", "revert-layer").play,
};
export const BottomSectionStroke: Story = {
  ...pointerEventsOf("bottom", "stroke"),
  play: pointerEventsOf("bottom", "stroke").play,
};
export const BottomSectionUnset: Story = {
  ...pointerEventsOf("bottom", "unset"),
  play: pointerEventsOf("bottom", "unset").play,
};
export const BottomSectionVisible: Story = {
  ...pointerEventsOf("bottom", "visible"),
  play: pointerEventsOf("bottom", "visible").play,
};
export const BottomSectionVisibleFill: Story = {
  ...pointerEventsOf("bottom", "visibleFill"),
  play: pointerEventsOf("bottom", "visibleFill").play,
};
export const BottomSectionVisiblePainted: Story = {
  ...pointerEventsOf("bottom", "visiblePainted"),
  play: pointerEventsOf("bottom", "visiblePainted").play,
};
export const BottomSectionVisibleStroke: Story = {
  ...pointerEventsOf("bottom", "visibleStroke"),
  play: pointerEventsOf("bottom", "visibleStroke").play,
};
