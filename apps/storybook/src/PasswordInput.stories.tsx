import { PasswordInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const name = "Passcode";

const meta = {
  component: PasswordInput,
  argTypes: argTypesOf(PasswordInput),
  args: { "aria-label": name },
} satisfies ComponentMeta<typeof PasswordInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = ReturnType<typeof within>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({
  error: "Too short",
  success: "Looks good",
  role: null,
  name,
});

const fieldStories = fieldStoriesOf(null, { label: "New passcode", error: "Too short" });

const field = (canvas: Canvas) => canvas.getByLabelText(name);

const toggle = (canvas: Canvas) =>
  canvas.getByRole("button", { name: "Toggle password visibility" });

export const Typed: Story = {
  args: { onInput: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.type(field(canvas), "correct horse");
    await expect(field(canvas)).toHaveValue("correct horse");
    await expect(field(canvas)).toHaveAttribute("type", "password");
    await expect(args.onInput).toHaveBeenCalled();
  },
};

export const Toggled: Story = {
  args: { defaultValue: "correct horse", onVisibilityChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(toggle(canvas));
    await waitFor(() => expect(field(canvas)).toHaveAttribute("type", "text"));
    await expect(args.onVisibilityChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(toggle(canvas));
    await waitFor(() => expect(field(canvas)).toHaveAttribute("type", "password"));
    await expect(args.onVisibilityChange).toHaveBeenLastCalledWith(false);
  },
};

export const ShownAtTheStart: Story = {
  args: { defaultValue: "correct horse", defaultVisible: true },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveAttribute("type", "text");
    await expect(toggle(canvas)).toHaveAttribute("aria-pressed", "true");
  },
};

export const HiddenAtTheStart: Story = {
  args: { defaultValue: "correct horse", defaultVisible: false },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveAttribute("type", "password");
  },
};

export const ShownByTheApp: Story = {
  args: { defaultValue: "correct horse", visible: true },
  play: async ({ canvas }) => {
    await userEvent.click(toggle(canvas));
    await expect(field(canvas)).toHaveAttribute("type", "text");
  },
};

export const HiddenByTheApp: Story = {
  args: { defaultValue: "correct horse", visible: false },
  play: async ({ canvas }) => {
    await userEvent.click(toggle(canvas));
    await expect(field(canvas)).toHaveAttribute("type", "password");
  },
};

export const ReachedByTab: Story = {
  args: { visibilityToggleFocusable: true },
  play: async ({ canvas }) => {
    await userEvent.click(field(canvas));
    await userEvent.tab();
    await expect(toggle(canvas)).toHaveFocus();
  },
};

export const SkippedByTab: Story = {
  args: { visibilityToggleFocusable: false },
  play: async ({ canvas }) => {
    await userEvent.click(field(canvas));
    await userEvent.tab();
    await expect(toggle(canvas)).not.toHaveFocus();
  },
};

export const OwnIcon: Story = {
  args: {
    visibilityToggleIcon: (props) => <span aria-hidden="true">{props.reveal ? "🙈" : "👁"}</span>,
    visibilityToggleButtonProps: { "aria-label": "Show the letters", color: "blue" },
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Show the letters" });
    await expect(button).toHaveTextContent("👁");
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveTextContent("🙈"));
  },
};

export const NewPassword: Story = {
  args: { autocomplete: "new-password" },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveAttribute("autocomplete", "new-password");
  },
};

const sized = (size: "xs" | "sm" | "md" | "lg" | "xl", width: number) => ({
  args: { size, defaultValue: "correct horse" },
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(toggle(canvas).getBoundingClientRect().width).toBe(width);
  },
});

export const SizeXs: Story = { ...sized("xs", 24), play: sized("xs", 24).play };

export const SizeSm: Story = { ...sized("sm", 26), play: sized("sm", 26).play };

export const SizeMd: Story = { ...sized("md", 28), play: sized("md", 28).play };

export const SizeLg: Story = { ...sized("lg", 32), play: sized("lg", 32).play };

export const SizeXl: Story = { ...sized("xl", 40), play: sized("xl", 40).play };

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
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const LoadingOnTheLeft: Story = {
  args: { loading: true, loadingPosition: "left" },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="left"]')).not.toBeNull();
    await expect(toggle(canvas)).toBeVisible();
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="left"]')).toBeNull();
    await expect(toggle(canvas)).toBeVisible();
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
    await expect(canvas.getByTestId("container")).toContainElement(field(canvas));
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
