import { TextInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { fieldStories, inAContainer, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: TextInput,
  argTypes: argTypesOf(TextInput),
  args: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
} satisfies ComponentMeta<typeof TextInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: "Enter an address", success: "Looks good" });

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

export const Sections: Story = { ...input.Sections, play: input.Sections.play };

export const Pointer: Story = { ...input.Pointer, play: input.Pointer.play };

export const NotPointer: Story = { ...input.NotPointer, play: input.NotPointer.play };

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
  play: inAContainer,
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = pointerEventsOf("left", "-moz-initial");
export const LeftSectionAll: Story = pointerEventsOf("left", "all");
export const LeftSectionAuto: Story = pointerEventsOf("left", "auto");
export const LeftSectionFill: Story = pointerEventsOf("left", "fill");
export const LeftSectionInherit: Story = pointerEventsOf("left", "inherit");
export const LeftSectionInitial: Story = pointerEventsOf("left", "initial");
export const LeftSectionNone: Story = pointerEventsOf("left", "none");
export const LeftSectionPainted: Story = pointerEventsOf("left", "painted");
export const LeftSectionRevert: Story = pointerEventsOf("left", "revert");
export const LeftSectionRevertLayer: Story = pointerEventsOf("left", "revert-layer");
export const LeftSectionStroke: Story = pointerEventsOf("left", "stroke");
export const LeftSectionUnset: Story = pointerEventsOf("left", "unset");
export const LeftSectionVisible: Story = pointerEventsOf("left", "visible");
export const LeftSectionVisibleFill: Story = pointerEventsOf("left", "visibleFill");
export const LeftSectionVisiblePainted: Story = pointerEventsOf("left", "visiblePainted");
export const LeftSectionVisibleStroke: Story = pointerEventsOf("left", "visibleStroke");
export const RightSectionMozInitial: Story = pointerEventsOf("right", "-moz-initial");
export const RightSectionAll: Story = pointerEventsOf("right", "all");
export const RightSectionAuto: Story = pointerEventsOf("right", "auto");
export const RightSectionFill: Story = pointerEventsOf("right", "fill");
export const RightSectionInherit: Story = pointerEventsOf("right", "inherit");
export const RightSectionInitial: Story = pointerEventsOf("right", "initial");
export const RightSectionNone: Story = pointerEventsOf("right", "none");
export const RightSectionPainted: Story = pointerEventsOf("right", "painted");
export const RightSectionRevert: Story = pointerEventsOf("right", "revert");
export const RightSectionRevertLayer: Story = pointerEventsOf("right", "revert-layer");
export const RightSectionStroke: Story = pointerEventsOf("right", "stroke");
export const RightSectionUnset: Story = pointerEventsOf("right", "unset");
export const RightSectionVisible: Story = pointerEventsOf("right", "visible");
export const RightSectionVisibleFill: Story = pointerEventsOf("right", "visibleFill");
export const RightSectionVisiblePainted: Story = pointerEventsOf("right", "visiblePainted");
export const RightSectionVisibleStroke: Story = pointerEventsOf("right", "visibleStroke");
