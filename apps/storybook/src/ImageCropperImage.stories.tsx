import { ImageCropper, type ImageCropperImageProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { cropperPhoto, imageOf, windowShown } from "#/cropper-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: ImageCropper.Image,
  argTypes: argTypesOf(ImageCropper.Image),
  args: { alt: "A house by the mountains" },
  render: (args: ImageCropperImageProps) => (
    <ImageCropper src={cropperPhoto} w={320}>
      <ImageCropper.Viewport>
        <ImageCropper.Image {...args} />
      </ImageCropper.Viewport>
    </ImageCropper>
  ),
} satisfies ComponentMeta<typeof ImageCropper.Image>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    await expect(canvas.getByRole("img", { name: "A house by the mountains" })).toHaveAttribute(
      "src",
      cropperPhoto,
    );
  },
};

const square =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%3E%3Crect%20width%3D%2280%22%20height%3D%2280%22%20fill%3D%22%23862e9c%22%2F%3E%3C%2Fsvg%3E";

export const OwnSource: Story = {
  args: { src: square, alt: "" },
  play: async ({ canvasElement }) => {
    await windowShown(canvasElement);
    const { width, height } = imageOf(canvasElement).getBoundingClientRect();
    await expect(width).toBe(height);
    await expect(imageOf(canvasElement)).toHaveAttribute("src", square);
  },
};
