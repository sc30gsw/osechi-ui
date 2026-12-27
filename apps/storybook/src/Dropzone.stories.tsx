import { Image, SimpleGrid, Stack } from "@osechi/core";
import {
  Dropzone,
  type DropzoneProps,
  IMAGE_MIME_TYPE,
  MS_WORD_MIME_TYPE,
  PDF_MIME_TYPE,
} from "@osechi/dropzone";
import { createMemo, createSignal, For, onCleanup } from "solid-js";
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
  type Zone,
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
      <Dropzone.Uploading>Uploading the files</Dropzone.Uploading>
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

export const TakesDocumentsByTheirMimeTypes: Story = {
  args: { accept: [...PDF_MIME_TYPE, ...MS_WORD_MIME_TYPE] },
  play: async ({ args, canvasElement }) => {
    await dropOn(rootIn(canvasElement), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
    await dropOn(rootIn(canvasElement), [pdf]);
    await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([pdf]);
  },
};

const drawing = new File(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#0b5fae"/></svg>',
  ],
  "drawing.svg",
  { type: "image/svg+xml" },
);

function Preview(props: { file: File }) {
  const address = createMemo(() => {
    const made = URL.createObjectURL(props.file);
    onCleanup(() => URL.revokeObjectURL(made));
    return made;
  });
  return <Image src={address()} alt={props.file.name} h={96} radius="md" fit="contain" />;
}

export const PreviewsOfThePictures: Story = {
  args: { accept: IMAGE_MIME_TYPE },
  render: (args) => {
    const [pictures, setPictures] = createSignal<readonly File[]>([]);
    return (
      <Stack gap="sm">
        <Dropzone {...args} onDrop={(files) => setPictures((shown) => [...shown, ...files])}>
          Drag pictures here, or press to pick them
        </Dropzone>
        <SimpleGrid cols={4}>
          <For each={pictures()}>{(file) => <Preview file={file} />}</For>
        </SimpleGrid>
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    await dropOn(rootIn(canvasElement), [drawing]);
    const picture = await canvas.findByRole<HTMLImageElement>("img", { name: "drawing.svg" });
    await waitFor(() => expect(picture.naturalWidth).toBe(96));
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
  args: { loading: true },
  play: async ({ args, canvas, canvasElement }) => {
    const loading = canvas.getByRole("status");
    await expect(loading).toHaveTextContent("Loading");
    await expect(loading.querySelector("[data-type]")).toHaveAttribute("data-type", "oval");
    await dropOn(rootIn(canvasElement), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
  },
};

export const LoadingWithAnotherLoader: Story = {
  args: { loading: true },
  render: (args: DropzoneProps) => (
    <Stack>
      <Dropzone {...args} loaderProps={{ type: "bars" }}>
        Drag photos here
      </Dropzone>
      <Dropzone {...args} loaderProps={{ type: "dots" }}>
        Drag songs here
      </Dropzone>
      <Dropzone {...args} loadingLabel="" loaderProps={{ children: "Reading the files" }}>
        Drag letters here
      </Dropzone>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const [bars, dots, own] = canvas.getAllByRole("status");
    await expect(bars?.querySelector('[data-type="bars"]')).toBeInTheDocument();
    await expect(dots?.querySelector('[data-type="dots"]')).toBeInTheDocument();
    await expect(own).toHaveTextContent(/^Reading the files$/u);
  },
};

export const Uploading: Story = {
  args: { progress: 40, progressProps: { "aria-label": "Photos sent" } },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(canvas.getByText("Uploading the files")).toBeVisible();
    await expect(canvas.queryByText("Drag files here, or press to pick them")).toBeNull();
    await expect(canvas.getByRole("progressbar", { name: "Photos sent" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
    await dropOn(rootIn(canvasElement), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
  },
};

export const LoadingLabel: Story = {
  args: { loading: true, loadingLabel: "Reading the photos" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(/^Reading the photos$/u);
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

const played =
  (story: { readonly play: (zone: Zone) => Promise<void> }) =>
  ({ args, canvasElement }: { args: Zone["args"]; canvasElement: HTMLElement }) =>
    story.play({ root: rootIn(canvasElement), args });

export const TakesFiles: Story = {
  args: dropzoneStories.TakesFiles.args,
  play: played(dropzoneStories.TakesFiles),
};

export const LightVariant: Story = {
  args: dropzoneStories.LightVariant.args,
  play: played(dropzoneStories.LightVariant),
};

export const SeveralFiles: Story = {
  args: dropzoneStories.SeveralFiles.args,
  play: played(dropzoneStories.SeveralFiles),
};

export const OneFileAtATime: Story = {
  args: dropzoneStories.OneFileAtATime.args,
  play: played(dropzoneStories.OneFileAtATime),
};

export const CheckedByTheApp: Story = {
  args: dropzoneStories.CheckedByTheApp.args,
  play: played(dropzoneStories.CheckedByTheApp),
};

export const FilesReadByTheApp: Story = {
  args: dropzoneStories.FilesReadByTheApp.args,
  play: played(dropzoneStories.FilesReadByTheApp),
};

export const OpensByPressAndKey: Story = {
  args: dropzoneStories.OpensByPressAndKey.args,
  play: played(dropzoneStories.OpensByPressAndKey),
};

export const OpensOnlyFromCode: Story = {
  args: dropzoneStories.OpensOnlyFromCode.args,
  play: played(dropzoneStories.OpensOnlyFromCode),
};

export const TellsOfDrags: Story = {
  args: dropzoneStories.TellsOfDrags.args,
  play: played(dropzoneStories.TellsOfDrags),
};

export const TakesNoDrags: Story = {
  args: dropzoneStories.TakesNoDrags.args,
  play: played(dropzoneStories.TakesNoDrags),
};

export const DragsReachThePage: Story = {
  args: dropzoneStories.DragsReachThePage.args,
  play: played(dropzoneStories.DragsReachThePage),
};

export const DragsStayInside: Story = {
  args: dropzoneStories.DragsStayInside.args,
  play: played(dropzoneStories.DragsStayInside),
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
  play: played(dropzoneStories.OpensTheFileSystemPicker),
};

export const OpensTheInputsDialog: Story = {
  args: dropzoneStories.OpensTheInputsDialog.args,
  play: played(dropzoneStories.OpensTheInputsDialog),
};

export const ContentTakesPresses: Story = {
  args: dropzoneStories.ContentTakesPresses.args,
  play: played(dropzoneStories.ContentTakesPresses),
};

export const ContentTakesNoPresses: Story = {
  args: dropzoneStories.ContentTakesNoPresses.args,
  play: played(dropzoneStories.ContentTakesNoPresses),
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
