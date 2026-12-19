import { Input } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Input,
  argTypes: argTypesOf(Input),
  args: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
} satisfies ComponentMeta<typeof Input>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: true, success: true });

export const Typed: Story = { ...input.Typed, play: input.Typed.play };

export const Disabled: Story = { ...input.Disabled, play: input.Disabled.play };

export const Enabled: Story = { ...input.Enabled, play: input.Enabled.play };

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

export const Invalid: Story = {
  args: { error: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  },
};

export const Valid: Story = {
  args: { error: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "aria-invalid",
    );
  },
};

export const Succeeded: Story = {
  args: { success: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-success");
  },
};

export const NotSucceeded: Story = {
  args: { success: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "data-success",
    );
  },
};

export const Required: Story = {
  args: { required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toBeRequired();
  },
};

export const NotRequired: Story = {
  args: { required: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toBeRequired();
  },
};

export const WithAria: Story = {
  args: { error: true, withAria: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid");
  },
};

export const WithoutAria: Story = {
  args: { error: true, withAria: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "aria-invalid",
    );
  },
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
