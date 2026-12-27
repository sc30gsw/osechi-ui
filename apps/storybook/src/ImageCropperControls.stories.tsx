import { ImageCropper, type ImageCropperControlsProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { cropperPhoto, shapeOf, windowShown } from "#/cropper-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: ImageCropper.Controls,
  argTypes: argTypesOf(ImageCropper.Controls),
  args: {},
  render: (args: ImageCropperControlsProps) => (
    <ImageCropper src={cropperPhoto} w={320}>
      <ImageCropper.Viewport>
        <ImageCropper.Image />
      </ImageCropper.Viewport>
      <ImageCropper.Controls {...args} />
    </ImageCropper>
  ),
} satisfies ComponentMeta<typeof ImageCropper.Controls>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Flip vertical" }));
    await waitFor(() => expect(shapeOf(canvasElement)).toEqual([1, 0, 0, -1]));
  },
};

export const OwnContent: Story = {
  args: { children: "Pinch to zoom" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Pinch to zoom")).toBeVisible();
    await expect(canvas.queryByRole("slider")).toBeNull();
  },
};
