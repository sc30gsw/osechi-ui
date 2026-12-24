import { NativeSelect } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const addresses = ["ume@example.com", "matsu@example.com", "take@example.com"];

const meta = {
  component: NativeSelect,
  argTypes: argTypesOf(NativeSelect),
  args: { "aria-label": "Email", data: addresses },
} satisfies ComponentMeta<typeof NativeSelect>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: "Pick an address", success: "Looks good", role: "combobox" });

const fieldStories = fieldStoriesOf("combobox");

export const Chosen: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    const select = canvas.getByRole("combobox");
    await userEvent.selectOptions(select, "take@example.com");
    await expect(select).toHaveValue("take@example.com");
    await expect(args.onChange).toHaveBeenCalledOnce();
  },
};

export const Groups: Story = {
  args: {
    data: [
      "ume@example.com",
      {
        group: "Shared",
        items: [
          { value: "team", label: "The team" },
          { value: "old", label: "The old team", disabled: true },
        ],
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Shared" })).toBeInTheDocument();
    await expect(canvas.getByRole("option", { name: "The team" })).toHaveValue("team");
    await expect(canvas.getByRole("option", { name: "The old team" })).toBeDisabled();
  },
};

export const OptionsAsChildren: Story = {
  render: (args) => (
    <NativeSelect {...args}>
      <option value="work">Work</option>
      <option value="home">Home</option>
    </NativeSelect>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Work",
      "Home",
    ]);
  },
};

export const HeldByTheApp: Story = {
  args: { value: "matsu@example.com" },
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox");
    await userEvent.selectOptions(select, "take@example.com");
    await waitFor(() => expect(select).toHaveValue("matsu@example.com"));
  },
};

export const ChosenFirst: Story = {
  args: { defaultValue: "take@example.com" },
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox");
    await expect(select).toHaveValue("take@example.com");
    await userEvent.selectOptions(select, "ume@example.com");
    await expect(select).toHaveValue("ume@example.com");
  },
};

export const Multiple: Story = {
  args: { multiple: true, defaultValue: ["ume@example.com", "take@example.com"] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("listbox")).toHaveValue(["ume@example.com", "take@example.com"]);
  },
};

export const MultipleInFullView: Story = {
  args: { multiple: true, multiline: true, defaultValue: ["ume@example.com", "take@example.com"] },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("listbox");
    await expect(list.scrollHeight).toBeLessThanOrEqual(list.clientHeight);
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

export const Loading: Story = {
  args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-position="right"] > svg[viewBox="0 0 16 16"]'),
    ).toBeNull();
  },
};

export const LoadingOnTheLeft: Story = {
  args: { loading: true, loadingPosition: "left" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="left"]')).not.toBeNull();
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="right"] > svg')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-position="left"]')).toBeNull();
  },
};

export const Sections: Story = {
  args: {
    leftSection: "L",
    leftSectionWidth: 40,
    rightSection: "R",
    rightSectionWidth: 40,
    bottomSection: "B",
    bottomSectionProps: { title: "The bottom section" },
    size: "lg",
    radius: "xs",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("L")).toBeInTheDocument();
    await expect(canvas.getByText("R")).toBeInTheDocument();
    await expect(canvas.getByTitle("The bottom section")).toHaveTextContent("B");
  },
};

export const ThreeRows: Story = {
  args: { inputSize: "3", rightSection: " " },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("listbox")).toHaveAttribute("size", "3");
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
  play: fieldStories.InAContainer.play,
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...pointerEventsOf("left", "-moz-initial", "combobox"),
  play: pointerEventsOf("left", "-moz-initial", "combobox").play,
};
export const LeftSectionAll: Story = {
  ...pointerEventsOf("left", "all", "combobox"),
  play: pointerEventsOf("left", "all", "combobox").play,
};
export const LeftSectionAuto: Story = {
  ...pointerEventsOf("left", "auto", "combobox"),
  play: pointerEventsOf("left", "auto", "combobox").play,
};
export const LeftSectionFill: Story = {
  ...pointerEventsOf("left", "fill", "combobox"),
  play: pointerEventsOf("left", "fill", "combobox").play,
};
export const LeftSectionInherit: Story = {
  ...pointerEventsOf("left", "inherit", "combobox"),
  play: pointerEventsOf("left", "inherit", "combobox").play,
};
export const LeftSectionInitial: Story = {
  ...pointerEventsOf("left", "initial", "combobox"),
  play: pointerEventsOf("left", "initial", "combobox").play,
};
export const LeftSectionNone: Story = {
  ...pointerEventsOf("left", "none", "combobox"),
  play: pointerEventsOf("left", "none", "combobox").play,
};
export const LeftSectionPainted: Story = {
  ...pointerEventsOf("left", "painted", "combobox"),
  play: pointerEventsOf("left", "painted", "combobox").play,
};
export const LeftSectionRevert: Story = {
  ...pointerEventsOf("left", "revert", "combobox"),
  play: pointerEventsOf("left", "revert", "combobox").play,
};
export const LeftSectionRevertLayer: Story = {
  ...pointerEventsOf("left", "revert-layer", "combobox"),
  play: pointerEventsOf("left", "revert-layer", "combobox").play,
};
export const LeftSectionStroke: Story = {
  ...pointerEventsOf("left", "stroke", "combobox"),
  play: pointerEventsOf("left", "stroke", "combobox").play,
};
export const LeftSectionUnset: Story = {
  ...pointerEventsOf("left", "unset", "combobox"),
  play: pointerEventsOf("left", "unset", "combobox").play,
};
export const LeftSectionVisible: Story = {
  ...pointerEventsOf("left", "visible", "combobox"),
  play: pointerEventsOf("left", "visible", "combobox").play,
};
export const LeftSectionVisibleFill: Story = {
  ...pointerEventsOf("left", "visibleFill", "combobox"),
  play: pointerEventsOf("left", "visibleFill", "combobox").play,
};
export const LeftSectionVisiblePainted: Story = {
  ...pointerEventsOf("left", "visiblePainted", "combobox"),
  play: pointerEventsOf("left", "visiblePainted", "combobox").play,
};
export const LeftSectionVisibleStroke: Story = {
  ...pointerEventsOf("left", "visibleStroke", "combobox"),
  play: pointerEventsOf("left", "visibleStroke", "combobox").play,
};
export const RightSectionMozInitial: Story = {
  ...pointerEventsOf("right", "-moz-initial", "combobox"),
  play: pointerEventsOf("right", "-moz-initial", "combobox").play,
};
export const RightSectionAll: Story = {
  ...pointerEventsOf("right", "all", "combobox"),
  play: pointerEventsOf("right", "all", "combobox").play,
};
export const RightSectionAuto: Story = {
  ...pointerEventsOf("right", "auto", "combobox"),
  play: pointerEventsOf("right", "auto", "combobox").play,
};
export const RightSectionFill: Story = {
  ...pointerEventsOf("right", "fill", "combobox"),
  play: pointerEventsOf("right", "fill", "combobox").play,
};
export const RightSectionInherit: Story = {
  ...pointerEventsOf("right", "inherit", "combobox"),
  play: pointerEventsOf("right", "inherit", "combobox").play,
};
export const RightSectionInitial: Story = {
  ...pointerEventsOf("right", "initial", "combobox"),
  play: pointerEventsOf("right", "initial", "combobox").play,
};
export const RightSectionNone: Story = {
  ...pointerEventsOf("right", "none", "combobox"),
  play: pointerEventsOf("right", "none", "combobox").play,
};
export const RightSectionPainted: Story = {
  ...pointerEventsOf("right", "painted", "combobox"),
  play: pointerEventsOf("right", "painted", "combobox").play,
};
export const RightSectionRevert: Story = {
  ...pointerEventsOf("right", "revert", "combobox"),
  play: pointerEventsOf("right", "revert", "combobox").play,
};
export const RightSectionRevertLayer: Story = {
  ...pointerEventsOf("right", "revert-layer", "combobox"),
  play: pointerEventsOf("right", "revert-layer", "combobox").play,
};
export const RightSectionStroke: Story = {
  ...pointerEventsOf("right", "stroke", "combobox"),
  play: pointerEventsOf("right", "stroke", "combobox").play,
};
export const RightSectionUnset: Story = {
  ...pointerEventsOf("right", "unset", "combobox"),
  play: pointerEventsOf("right", "unset", "combobox").play,
};
export const RightSectionVisible: Story = {
  ...pointerEventsOf("right", "visible", "combobox"),
  play: pointerEventsOf("right", "visible", "combobox").play,
};
export const RightSectionVisibleFill: Story = {
  ...pointerEventsOf("right", "visibleFill", "combobox"),
  play: pointerEventsOf("right", "visibleFill", "combobox").play,
};
export const RightSectionVisiblePainted: Story = {
  ...pointerEventsOf("right", "visiblePainted", "combobox"),
  play: pointerEventsOf("right", "visiblePainted", "combobox").play,
};
export const RightSectionVisibleStroke: Story = {
  ...pointerEventsOf("right", "visibleStroke", "combobox"),
  play: pointerEventsOf("right", "visibleStroke", "combobox").play,
};
