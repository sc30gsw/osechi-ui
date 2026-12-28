import { Dropzone, type DropzoneFullScreenProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  afterDragging,
  coverOnThePage,
  dropOn,
  dropzoneStories,
  pdf,
  photo,
  rootIn,
  type Zone,
} from "#/dropzone-plays.ts";

const meta = {
  component: Dropzone.FullScreen,
  argTypes: argTypesOf(Dropzone.FullScreen),
  args: { onDrop: fn(), onReject: fn(), children: "Drop the files anywhere" },
  render: (args: DropzoneFullScreenProps) => (
    <>
      <p>Drag files over this page.</p>
      <Dropzone.FullScreen {...args} />
    </>
  ),
} satisfies ComponentMeta<typeof Dropzone.FullScreen>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const HiddenAtRest: Story = {
  play: async () => {
    await expect(coverOnThePage()).not.toBeVisible();
  },
};

export const FilesOverThePage: Story = {
  args: { active: true, zIndex: 400 },
  play: async ({ canvas }) => {
    await afterDragging(coverOnThePage(), [photo]);
    await expect(coverOnThePage()).toHaveStyle({ "pointer-events": "auto" });
    await expect(canvas.getByText("Drag files over this page.")).toBeInTheDocument();
  },
};

export const DroppedOn: Story = {
  play: async ({ args }) => {
    await afterDragging(coverOnThePage(), [photo]);
    await dropOn(rootIn(coverOnThePage()), [photo]);
    await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([photo]);
    await expect(coverOnThePage()).toHaveStyle({ "pointer-events": "none" });
  },
};

export const Inactive: Story = {
  args: { active: false },
  play: async () => {
    await afterDragging(coverOnThePage(), [photo]);
    await expect(coverOnThePage()).not.toBeVisible();
  },
};

const played =
  (story: { readonly play: (zone: Zone) => Promise<void> }) =>
  ({ args }: { args: Zone["args"] }) =>
    story.play({ root: rootIn(coverOnThePage()), args });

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

export const FilledVariant: Story = {
  args: {
    variant: "filled",
    radius: "md",
    acceptColor: "teal",
    rejectColor: "orange",
    accept: ["image/*"],
    maxSize: 0,
  },
  play: async ({ args }) => {
    await expect(rootIn(coverOnThePage())).toHaveAttribute("data-variant", "filled");
    await dropOn(rootIn(coverOnThePage()), [pdf]);
    await expect(args.onReject).toHaveBeenCalledOnce();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args }) => {
    await dropOn(rootIn(coverOnThePage()), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
  },
};

export const Loading: Story = {
  args: { loading: true, loadingLabel: "Reading the photos", loaderProps: { type: "dots" } },
  play: async ({ args }) => {
    await afterDragging(coverOnThePage(), [photo]);
    await expect(await within(coverOnThePage()).findByRole("status")).toHaveTextContent(
      /^Reading the photos$/u,
    );
    await expect(coverOnThePage().querySelector('[data-type="dots"]')).toBeInTheDocument();
    await dropOn(rootIn(coverOnThePage()), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
  },
};

export const Uploading: Story = {
  args: { progress: 40, progressProps: { color: "teal" } },
  play: async ({ args }) => {
    await expect(rootIn(coverOnThePage())).toHaveAttribute("data-uploading");
    await dropOn(rootIn(coverOnThePage()), [photo]);
    await expect(args.onDrop).not.toHaveBeenCalled();
  },
};

export const InAPortal: Story = {
  args: { withinPortal: true, portalProps: { id: "drop-portal", reuseTargetNode: false } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).not.toContainElement(coverOnThePage());
    await expect(document.getElementById("drop-portal")).toContainElement(coverOnThePage());
  },
};

export const InPlace: Story = {
  args: { withinPortal: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toContainElement(coverOnThePage());
  },
};
