import { Dropzone, type DropzoneFullScreenProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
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

export const TakesFiles: Story = {
  args: dropzoneStories.TakesFiles.args,
  play: ({ args }) => dropzoneStories.TakesFiles.play({ root: rootIn(coverOnThePage()), args }),
};

export const LightVariant: Story = {
  args: dropzoneStories.LightVariant.args,
  play: ({ args }) => dropzoneStories.LightVariant.play({ root: rootIn(coverOnThePage()), args }),
};

export const SeveralFiles: Story = {
  args: dropzoneStories.SeveralFiles.args,
  play: ({ args }) => dropzoneStories.SeveralFiles.play({ root: rootIn(coverOnThePage()), args }),
};

export const OneFileAtATime: Story = {
  args: dropzoneStories.OneFileAtATime.args,
  play: ({ args }) => dropzoneStories.OneFileAtATime.play({ root: rootIn(coverOnThePage()), args }),
};

export const CheckedByTheApp: Story = {
  args: dropzoneStories.CheckedByTheApp.args,
  play: ({ args }) =>
    dropzoneStories.CheckedByTheApp.play({ root: rootIn(coverOnThePage()), args }),
};

export const FilesReadByTheApp: Story = {
  args: dropzoneStories.FilesReadByTheApp.args,
  play: ({ args }) =>
    dropzoneStories.FilesReadByTheApp.play({ root: rootIn(coverOnThePage()), args }),
};

export const OpensByPressAndKey: Story = {
  args: dropzoneStories.OpensByPressAndKey.args,
  play: ({ args }) =>
    dropzoneStories.OpensByPressAndKey.play({ root: rootIn(coverOnThePage()), args }),
};

export const OpensOnlyFromCode: Story = {
  args: dropzoneStories.OpensOnlyFromCode.args,
  play: ({ args }) =>
    dropzoneStories.OpensOnlyFromCode.play({ root: rootIn(coverOnThePage()), args }),
};

export const TellsOfDrags: Story = {
  args: dropzoneStories.TellsOfDrags.args,
  play: ({ args }) => dropzoneStories.TellsOfDrags.play({ root: rootIn(coverOnThePage()), args }),
};

export const TakesNoDrags: Story = {
  args: dropzoneStories.TakesNoDrags.args,
  play: ({ args }) => dropzoneStories.TakesNoDrags.play({ root: rootIn(coverOnThePage()), args }),
};

export const DragsReachThePage: Story = {
  args: dropzoneStories.DragsReachThePage.args,
  play: ({ args }) =>
    dropzoneStories.DragsReachThePage.play({ root: rootIn(coverOnThePage()), args }),
};

export const DragsStayInside: Story = {
  args: dropzoneStories.DragsStayInside.args,
  play: ({ args }) =>
    dropzoneStories.DragsStayInside.play({ root: rootIn(coverOnThePage()), args }),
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
  play: ({ args }) =>
    dropzoneStories.OpensTheFileSystemPicker.play({ root: rootIn(coverOnThePage()), args }),
};

export const OpensTheInputsDialog: Story = {
  args: dropzoneStories.OpensTheInputsDialog.args,
  play: ({ args }) =>
    dropzoneStories.OpensTheInputsDialog.play({ root: rootIn(coverOnThePage()), args }),
};

export const ContentTakesPresses: Story = {
  args: dropzoneStories.ContentTakesPresses.args,
  play: ({ args }) =>
    dropzoneStories.ContentTakesPresses.play({ root: rootIn(coverOnThePage()), args }),
};

export const ContentTakesNoPresses: Story = {
  args: dropzoneStories.ContentTakesNoPresses.args,
  play: ({ args }) =>
    dropzoneStories.ContentTakesNoPresses.play({ root: rootIn(coverOnThePage()), args }),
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
  args: { loading: true, loaderProps: { type: "dots" } },
  play: async ({ args }) => {
    await expect(coverOnThePage().querySelector('[data-type="dots"]')).toBeInTheDocument();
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
