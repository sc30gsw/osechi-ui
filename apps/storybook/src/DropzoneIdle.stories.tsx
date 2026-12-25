import { Dropzone, type DropzoneStatusProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterDragging, pdf, photo } from "#/dropzone-plays.ts";

const meta = {
  component: Dropzone.Idle,
  argTypes: argTypesOf(Dropzone.Idle),
  args: { children: "Drag an image here" },
  render: (args: DropzoneStatusProps) => (
    <Dropzone accept={["image/*"]} onDrop={() => undefined}>
      <Dropzone.Idle {...args} />
    </Dropzone>
  ),
} satisfies ComponentMeta<typeof Dropzone.Idle>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const FilesOver: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("Drag an image here")).toBeVisible();
    for (const files of [[photo], [pdf]]) {
      const away = await afterDragging(canvasElement, files);
      await expect(canvas.queryByText("Drag an image here")).toBeNull();
      await away();
    }
    await expect(canvas.getByText("Drag an image here")).toBeVisible();
  },
};
