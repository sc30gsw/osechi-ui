import { Button } from "@osechi/core";
import { PickerInputBase } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const name = "When";

const meta = {
  component: PickerInputBase,
  argTypes: argTypesOf(PickerInputBase),
  args: {
    "aria-label": name,
    type: "default",
    value: "2026-03-14",
    formattedValue: "March 14, 2026",
    dropdownOpened: false,
    onDropdownChange: fn(),
  },
} satisfies ComponentMeta<typeof PickerInputBase>;

export default meta;

type Story = ComponentStory<typeof meta>;

const input = inputStories({ error: "Too early", success: "Looks good", role: null, name });

const fieldStories = fieldStoriesOf(null, { label: "Arrival", error: "Too early" });

const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

const contentWithPresets = () => document.querySelector("[data-with-presets]");

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const ContentOfTheApp: Story = {
  args: { withPresets: true, onDropdownClose: fn() },
  render: (args) => {
    const [isOpen, setOpen] = createSignal(false);
    const [text, setText] = createSignal("");
    return (
      <PickerInputBase
        {...args}
        dropdownType="popover"
        placeholder="Not yet"
        formattedValue={text()}
        dropdownOpened={isOpen()}
        onDropdownChange={(opened) => setOpen(opened)}
      >
        <Button
          onClick={() => {
            setText("Tomorrow");
            setOpen(false);
          }}
        >
          Tomorrow
        </Button>
      </PickerInputBase>
    );
  },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByLabelText(name)).toHaveTextContent("Not yet");
    await userEvent.click(canvas.getByLabelText(name));
    await screen.findByRole("dialog");
    await expect(contentWithPresets()).not.toBeNull();
    await userEvent.click(await screen.findByRole("button", { name: "Tomorrow" }));
    await closed();
    await expect(canvas.getByLabelText(name)).toHaveTextContent("Tomorrow");
    await expect(args.onDropdownClose).toHaveBeenCalledOnce();
  },
};

export const OpenWithoutPresets: Story = {
  args: {
    dropdownOpened: true,
    dropdownType: "popover",
    withPresets: false,
    popoverProps: { withinPortal: false },
    children: "The content",
  },
  play: async ({ canvas }) => {
    await drawnIn(await canvas.findByRole("dialog"));
    await expect(contentWithPresets()).toBeNull();
  },
};

export const ReadyToTake: Story = {
  args: {
    dropdownOpened: true,
    dropdownType: "modal",
    modalProps: { radius: "lg" },
    children: "The content",
    submitDisabled: false,
    submitButtonLabel: "Take it",
    submitButtonProps: { variant: "filled" },
    onDropdownSubmit: fn(),
  },
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole("button", { name: "Take it" }));
    await expect(args.onDropdownSubmit).toHaveBeenCalledOnce();
  },
};

export const NotReadyToTake: Story = {
  args: {
    dropdownOpened: true,
    dropdownType: "modal",
    children: "The content",
    submitDisabled: true,
    onDropdownSubmit: fn(),
  },
  play: async () => {
    await expect(await screen.findByRole("button", { name: "Save" })).toBeDisabled();
  },
};

export const Clearable: Story = {
  args: {
    clearable: true,
    shouldClear: true,
    clearSectionMode: "both",
    clearButtonProps: { "aria-label": "Empty it" },
    rightSection: "R",
    onClear: fn(),
  },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText("R")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Empty it" }));
    await expect(args.onClear).toHaveBeenCalledOnce();
    await expect(args.onDropdownChange).not.toHaveBeenCalled();
  },
};

export const NothingToClear: Story = {
  args: { clearable: true, shouldClear: false },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")).toHaveLength(1);
  },
};

export const NotClearable: Story = {
  args: { clearable: false, shouldClear: true },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")).toHaveLength(1);
  },
};

export const SectionAlone: Story = {
  args: { clearable: true, shouldClear: true, clearSectionMode: "rightSection", rightSection: "R" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("R")).toBeVisible();
    await expect(canvas.getAllByRole("button")).toHaveLength(1);
  },
};

export const ClearButtonAlone: Story = {
  args: {
    clearable: true,
    shouldClear: true,
    clearSectionMode: "clear",
    clearButtonProps: { "aria-label": "Empty it" },
    rightSection: "R",
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("R")).toBeNull();
    await expect(canvas.getByRole("button", { name: "Empty it" })).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByLabelText(name));
    await expect(args.onDropdownChange).not.toHaveBeenCalled();
  },
};

export const NotReadOnly: Story = {
  args: { readOnly: false },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByLabelText(name));
    await expect(args.onDropdownChange).toHaveBeenCalledWith(true);
  },
};

const sentIn = (canvasElement: HTMLElement) => canvasElement.querySelector('input[name="when"]');

export const OneInAForm: Story = {
  args: { type: "default", name: "when" },
  play: async ({ canvasElement }) => {
    await expect(sentIn(canvasElement)).toHaveValue("2026-03-14");
  },
};

export const SeveralInAForm: Story = {
  args: {
    type: "multiple",
    value: ["2026-03-14", "2026-03-16"],
    name: "when",
    form: "booking",
    withTime: false,
  },
  play: async ({ canvasElement }) => {
    await expect(sentIn(canvasElement)).toHaveValue("2026-03-14, 2026-03-16");
    await expect(sentIn(canvasElement)).toHaveAttribute("form", "booking");
  },
};

export const RangeWithItsTimes: Story = {
  args: {
    type: "range",
    value: ["2026-03-14 09:30", "2026-03-16"],
    name: "when",
    withTime: true,
  },
  play: async ({ canvasElement }) => {
    await expect(sentIn(canvasElement)).toHaveValue("2026-03-14 09:30:00 – 2026-03-16 00:00:00");
  },
};

export const Disabled: Story = { ...input.Disabled, play: input.Disabled.play };

export const Enabled: Story = { ...input.Enabled, play: input.Enabled.play };

export const Required: Story = {
  args: { label: "Arrival", required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("*")).toBeInTheDocument();
  },
};

export const NotRequired: Story = {
  args: { label: "Arrival", required: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("*")).toBeNull();
  },
};

export const Labelled: Story = { ...fieldStories.Labelled, play: fieldStories.Labelled.play };

export const WithError: Story = { ...fieldStories.WithError, play: fieldStories.WithError.play };

export const WithSuccess: Story = {
  ...fieldStories.WithSuccess,
  play: fieldStories.WithSuccess.play,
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
  args: { ...fieldStories.WithoutAria.args, formattedValue: "" },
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
