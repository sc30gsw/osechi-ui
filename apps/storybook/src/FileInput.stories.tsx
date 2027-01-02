import { FileInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import {
  clearsBesideALoader,
  fieldStoriesOf,
  inputStories,
  pointerEventsOf,
} from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const name = "Receipt";

const meta = {
  component: FileInput,
  argTypes: argTypesOf(FileInput),
  args: { label: name, placeholder: "Pick a file" },
} satisfies ComponentMeta<typeof FileInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = ReturnType<typeof within>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({
  error: "Enter an address",
  success: "Looks good",
  role: null,
  name,
});

const fieldStories = fieldStoriesOf(null);

const tea = new File(["a"], "tea.png", { type: "image/png" });
const rice = new File(["b"], "rice.png", { type: "image/png" });

const field = (canvas: Canvas) => canvas.getByRole("button", { name: /^Receipt/ });

const hiddenIn = (canvasElement: HTMLElement) =>
  canvasElement.querySelector('input[type="file"]') as HTMLInputElement;

const picked = (canvasElement: HTMLElement, files: File | File[]) =>
  userEvent.upload(hiddenIn(canvasElement), files);

export const Picked: Story = {
  args: { onChange: fn(), accept: "image/png", capture: "environment", name: "receipt" },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(field(canvas)).toHaveTextContent("Pick a file");
    await picked(canvasElement, tea);
    await waitFor(() => expect(field(canvas)).toHaveTextContent("tea.png"));
    await expect(args.onChange).toHaveBeenCalledWith(tea);
  },
};

export const SeveralFiles: Story = {
  args: { multiple: true, onChange: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    await picked(canvasElement, [tea, rice]);
    await waitFor(() => expect(field(canvas)).toHaveTextContent("tea.png, rice.png"));
    await expect(args.onChange).toHaveBeenCalledWith([tea, rice]);
  },
};

export const OneFile: Story = {
  args: { multiple: false, defaultValue: tea },
  play: async ({ canvas, canvasElement }) => {
    await expect(hiddenIn(canvasElement)).not.toHaveAttribute("multiple");
    await picked(canvasElement, rice);
    await waitFor(() => expect(field(canvas)).toHaveTextContent("rice.png"));
  },
};

export const CameraAtTheBack: Story = {
  args: { capture: "environment" },
  play: async ({ canvasElement }) => {
    await expect(hiddenIn(canvasElement)).toHaveAttribute("capture", "environment");
  },
};

export const CameraAtTheFront: Story = {
  args: { capture: "user" },
  play: async ({ canvasElement }) => {
    await expect(hiddenIn(canvasElement)).toHaveAttribute("capture", "user");
  },
};

export const NoCamera: Story = {
  args: { capture: false },
  play: async ({ canvasElement }) => {
    await expect(hiddenIn(canvasElement)).not.toHaveAttribute("capture");
  },
};

export const InAFormElsewhere: Story = {
  args: { form: "order", name: "receipt", fileInputProps: { title: "The hidden input" } },
  render: (args) => (
    <>
      <form id="order" aria-label="Order" />
      <FileInput {...args} />
    </>
  ),
  play: async ({ canvas, canvasElement }) => {
    const form = canvas.getByRole<HTMLFormElement>("form", { name: "Order" });
    await expect(form.elements.namedItem("receipt")).toBe(hiddenIn(canvasElement));
    await expect(hiddenIn(canvasElement)).toHaveAttribute("title", "The hidden input");
  },
};

export const EmptiedByTheApp: Story = {
  args: { resetRef: fn() },
  play: async ({ args, canvasElement }) => {
    await picked(canvasElement, tea);
    await expect(hiddenIn(canvasElement).files).toHaveLength(1);
    const [reset] = (args.resetRef as ReturnType<typeof fn>).mock.lastCall as [() => void];
    reset();
    await expect(hiddenIn(canvasElement).files).toHaveLength(0);
  },
};

export const AsALink: Story = {
  render: () => (
    <FileInput
      component="a"
      attributes={{ input: { href: "#files" } }}
      label={name}
      placeholder="Pick a file"
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: /^Receipt/ })).toHaveTextContent("Pick a file");
  },
};

export const RenderRootAsAButton: Story = {
  args: {
    renderRoot: (control) => <button {...control} type="button" title="Drawn by the app" />,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle("Drawn by the app")).toHaveTextContent("Pick a file");
  },
};

export const HeldByTheApp: Story = {
  args: { value: tea },
  play: async ({ canvas, canvasElement }) => {
    await picked(canvasElement, rice);
    await expect(field(canvas)).toHaveTextContent("tea.png");
  },
};

export const WithoutTheClip: Story = {
  args: { rightSection: null },
  play: async ({ canvas }) => {
    await expect(field(canvas).parentElement?.querySelector("svg")).toBeNull();
  },
};

export const Clearable: Story = {
  args: {
    clearable: true,
    clearSectionMode: "both",
    rightSection: "R",
    defaultValue: tea,
    clearButtonProps: { "aria-label": "Remove the file" },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove the file" }));
    await waitFor(() => expect(field(canvas)).toHaveTextContent("Pick a file"));
    await expect(field(canvas)).toHaveFocus();
    await expect(canvas.getByText("R")).toBeVisible();
  },
};

export const OnlyTheClearButton: Story = {
  args: { clearable: true, clearSectionMode: "clear", rightSection: "R", defaultValue: tea },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" })).toBeVisible();
    await expect(canvas.queryByText("R")).toBeNull();
  },
};

export const OnlyTheRightSection: Story = {
  args: { clearable: true, clearSectionMode: "rightSection", rightSection: "R", defaultValue: tea },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Clear" })).toBeNull();
    await expect(canvas.getByText("R")).toBeVisible();
  },
};

export const NotClearable: Story = {
  args: { clearable: false, defaultValue: tea },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Clear" })).toBeNull();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, clearable: true, defaultValue: tea },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toBeEnabled();
    await expect(canvas.queryByRole("button", { name: "Clear" })).toBeNull();
  },
};

export const NotReadOnly: Story = {
  args: { readOnly: false, clearable: true, defaultValue: tea },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" })).toBeVisible();
  },
};

export const OwnValueComponent: Story = {
  args: {
    defaultValue: tea,
    valueComponent: (props) => <strong>{[props.value ?? []].flat().length} file</strong>,
  },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveTextContent("1 file");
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

export const Required: Story = {
  args: { required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("*")).toBeVisible();
  },
};

export const NotRequired: Story = {
  args: { required: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("*")).toBeNull();
  },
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

export const LoadingBesideTheClearButton: Story = {
  args: { clearable: true, defaultValue: tea, loading: true },
  play: clearsBesideALoader,
};

export const LoadingOnTheLeft: Story = {
  ...input.LoadingOnTheLeft,
  args: { ...input.LoadingOnTheLeft.args, rightSection: null },
  play: input.LoadingOnTheLeft.play,
};

export const NotLoading: Story = {
  ...input.NotLoading,
  args: { ...input.NotLoading.args, rightSection: null },
  play: input.NotLoading.play,
};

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
    bottomSection: "5 MB at most",
    bottomSectionProps: { title: "The limit" },
  },
  play: async ({ canvas }) => {
    const area = field(canvas).getBoundingClientRect();
    const section = canvas.getByTitle("The limit").getBoundingClientRect();
    await expect(section.bottom).toBeLessThan(area.bottom);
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
