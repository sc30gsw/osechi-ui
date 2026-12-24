import { Dropzone, type DropzoneProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  afterDragging,
  dropOn,
  dropzoneStories,
  nativeDialogs,
  pdf,
  photo,
  rootIn,
} from "#/dropzone-plays.ts";

const meta = {
  component: Dropzone,
  argTypes: argTypesOf(Dropzone),
  args: { onDrop: fn(), onReject: fn() },
  render: (args: DropzoneProps) => (
    <Dropzone {...args}>
      <Dropzone.Accept>Drop to add the files</Dropzone.Accept>
      <Dropzone.Reject>These files cannot be added</Dropzone.Reject>
      <Dropzone.Idle>Drag files here, or press to pick them</Dropzone.Idle>
    </Dropzone>
  ),
} satisfies ComponentMeta<typeof Dropzone>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    await expect(canvas.getByText("Drag files here, or press to pick them")).toBeVisible();
    await dropOn(rootIn(canvasElement), [photo]);
    await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([photo]);
  },
};

export const FilesThatPass: Story = {
  args: { accept: ["image/*"] },
  play: async ({ canvas, canvasElement }) => {
    await afterDragging(canvasElement, [photo]);
    await expect(canvas.getByText("Drop to add the files")).toBeVisible();
    await expect(rootIn(canvasElement)).toHaveAttribute("data-accept");
  },
};

export const FilesThatDoNotPass: Story = {
  args: { accept: ["image/*"] },
  play: async ({ canvas, canvasElement }) => {
    await afterDragging(canvasElement, [pdf]);
    await expect(canvas.getByText("These files cannot be added")).toBeVisible();
    await expect(rootIn(canvasElement)).toHaveAttribute("data-reject");
  },
};

export const FilledColors: Story = {
  args: { accept: ["image/*"], variant: "filled", acceptColor: "teal", rejectColor: "orange" },
  play: async ({ canvasElement }) => {
    await afterDragging(canvasElement, [photo]);
    await expect(rootIn(canvasElement)).toHaveAttribute("data-variant", "filled");
  },
};

export const RejectsLargeFiles: Story = {
  args: { maxSize: 0 },
  play: async ({ args, canvasElement }) => {
    await dropOn(rootIn(canvasElement), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
    await expect(args.onReject).toHaveBeenCalledExactlyOnceWith([
      { file: photo, errors: [{ code: "file-too-large", message: "File is larger than 0 bytes" }] },
    ]);
  },
};

export const Loading: Story = {
  args: { loading: true, loaderProps: { type: "dots" } },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(canvas.getByRole("status", { name: "Loading" })).toHaveAttribute(
      "data-type",
      "dots",
    );
    await dropOn(rootIn(canvasElement), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvasElement }) => {
    await dropOn(rootIn(canvasElement), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
    await expect(rootIn(canvasElement)).toHaveAttribute("data-disabled");
  },
};

export const OpenedByAPress: Story = {
  args: { radius: "md", onFileDialogOpen: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    const dialogs = nativeDialogs(canvas.getByLabelText<HTMLInputElement>("file upload"));
    rootIn(canvasElement).click();
    await waitFor(() => expect(args.onFileDialogOpen).toHaveBeenCalledOnce());
    await expect(dialogs.opened).toBe(1);
  },
};

export const TakesFiles: Story = {
  args: dropzoneStories.TakesFiles.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.TakesFiles.play({ root: rootIn(canvasElement), args }),
};

export const LightVariant: Story = {
  args: dropzoneStories.LightVariant.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.LightVariant.play({ root: rootIn(canvasElement), args }),
};

export const SeveralFiles: Story = {
  args: dropzoneStories.SeveralFiles.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.SeveralFiles.play({ root: rootIn(canvasElement), args }),
};

export const OneFileAtATime: Story = {
  args: dropzoneStories.OneFileAtATime.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.OneFileAtATime.play({ root: rootIn(canvasElement), args }),
};

export const CheckedByTheApp: Story = {
  args: dropzoneStories.CheckedByTheApp.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.CheckedByTheApp.play({ root: rootIn(canvasElement), args }),
};

export const FilesReadByTheApp: Story = {
  args: dropzoneStories.FilesReadByTheApp.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.FilesReadByTheApp.play({ root: rootIn(canvasElement), args }),
};

export const OpensByPressAndKey: Story = {
  args: dropzoneStories.OpensByPressAndKey.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.OpensByPressAndKey.play({ root: rootIn(canvasElement), args }),
};

export const OpensOnlyFromCode: Story = {
  args: dropzoneStories.OpensOnlyFromCode.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.OpensOnlyFromCode.play({ root: rootIn(canvasElement), args }),
};

export const TellsOfDrags: Story = {
  args: dropzoneStories.TellsOfDrags.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.TellsOfDrags.play({ root: rootIn(canvasElement), args }),
};

export const TakesNoDrags: Story = {
  args: dropzoneStories.TakesNoDrags.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.TakesNoDrags.play({ root: rootIn(canvasElement), args }),
};

export const DragsReachThePage: Story = {
  args: dropzoneStories.DragsReachThePage.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.DragsReachThePage.play({ root: rootIn(canvasElement), args }),
};

export const DragsStayInside: Story = {
  args: dropzoneStories.DragsStayInside.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.DragsStayInside.play({ root: rootIn(canvasElement), args }),
};

export const KeepsThePageOnADropBeside: Story = {
  args: dropzoneStories.KeepsThePageOnADropBeside.args,
  play: dropzoneStories.KeepsThePageOnADropBeside.play,
};

export const LeavesADropBesideToTheBrowser: Story = {
  args: dropzoneStories.LeavesADropBesideToTheBrowser.args,
  play: dropzoneStories.LeavesADropBesideToTheBrowser.play,
};

export const OpensTheFileSystemPicker: Story = {
  args: dropzoneStories.OpensTheFileSystemPicker.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.OpensTheFileSystemPicker.play({ root: rootIn(canvasElement), args }),
};

export const OpensTheInputsDialog: Story = {
  args: dropzoneStories.OpensTheInputsDialog.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.OpensTheInputsDialog.play({ root: rootIn(canvasElement), args }),
};

export const ContentTakesPresses: Story = {
  args: dropzoneStories.ContentTakesPresses.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.ContentTakesPresses.play({ root: rootIn(canvasElement), args }),
};

export const ContentTakesNoPresses: Story = {
  args: dropzoneStories.ContentTakesNoPresses.args,
  play: ({ args, canvasElement }) =>
    dropzoneStories.ContentTakesNoPresses.play({ root: rootIn(canvasElement), args }),
};

export const FocusedAtFirst: Story = {
  args: { autoFocus: true },
  play: async ({ canvasElement }) => {
    await expect(rootIn(canvasElement)).toHaveFocus();
  },
};

export const NotFocusedAtFirst: Story = {
  args: { autoFocus: false },
  play: async ({ canvasElement }) => {
    await expect(rootIn(canvasElement)).not.toHaveFocus();
  },
};
