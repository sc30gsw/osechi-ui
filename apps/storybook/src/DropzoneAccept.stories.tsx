import { Dropzone, type DropzoneStatusProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterDragging, photo } from "#/dropzone-plays.ts";

const meta = {
  component: Dropzone.Accept,
  argTypes: argTypesOf(Dropzone.Accept),
  args: { children: "Drop to add the image" },
  render: (args: DropzoneStatusProps) => (
    <Dropzone accept={["image/*"]} onDrop={() => undefined}>
      <Dropzone.Accept {...args} />
    </Dropzone>
  ),
} satisfies ComponentMeta<typeof Dropzone.Accept>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const FilesOver: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByText("Drop to add the image")).toBeNull();
    await afterDragging(canvasElement, [photo]);
    await expect(canvas.getByText("Drop to add the image")).toBeVisible();
  },
};
