import { Dropzone, type DropzoneFullScreenProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterDragging, coverOnThePage, dropOn, photo, rootIn } from "#/dropzone-plays.ts";

const meta = {
  component: Dropzone.FullScreen,
  argTypes: argTypesOf(Dropzone.FullScreen),
  args: { onDrop: fn(), children: "Drop the files anywhere" },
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
