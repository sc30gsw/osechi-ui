import { ImageCropper, type ImageCropperViewportProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { cropperPhoto, viewportOf, windowShown } from "#/cropper-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: ImageCropper.Viewport,
  argTypes: argTypesOf(ImageCropper.Viewport),
  args: { "aria-label": "Your photo" },
  render: (args: ImageCropperViewportProps) => (
    <ImageCropper src={cropperPhoto} w={320}>
      <ImageCropper.Viewport {...args}>
        <ImageCropper.Image />
      </ImageCropper.Viewport>
    </ImageCropper>
  ),
} satisfies ComponentMeta<typeof ImageCropper.Viewport>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    await expect(canvas.getByRole("group", { name: "Your photo" })).toBe(viewportOf(canvasElement));
  },
};

export const Named: Story = {
  args: { "aria-label": undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Image cropper" })).toBeVisible();
  },
};
