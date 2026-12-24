import { Dropzone, type DropzoneFullScreenProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterDragging, coverOnThePage, dropOn, png, rootIn } from "#/dropzone-plays.ts";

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
    await afterDragging(coverOnThePage(), [png]);
    await expect(coverOnThePage()).toHaveStyle({ "pointer-events": "auto" });
    await expect(canvas.getByText("Drag files over this page.")).toBeInTheDocument();
  },
};

export const DroppedOn: Story = {
  play: async ({ args }) => {
    await afterDragging(coverOnThePage(), [png]);
    await dropOn(rootIn(coverOnThePage()), [png]);
    await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([png]);
    await expect(coverOnThePage()).toHaveStyle({ "pointer-events": "none" });
  },
};

export const Inactive: Story = {
  args: { active: false },
  play: async () => {
    await afterDragging(coverOnThePage(), [png]);
    await expect(coverOnThePage()).not.toBeVisible();
  },
};
