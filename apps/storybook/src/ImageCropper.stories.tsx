import {
  Button,
  createImageCropper,
  Group,
  Image,
  ImageCropper,
  type ImageCropperProps,
  Stack,
  Text,
} from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { createSignal, Show } from "solid-js";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  cropperPhoto,
  imageOf,
  placeOf,
  shapeOf,
  viewportOf,
  windowShown,
} from "#/cropper-plays.ts";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: ImageCropper,
  argTypes: argTypesOf(ImageCropper),
  args: { src: cropperPhoto, w: 320 },
} satisfies ComponentMeta<typeof ImageCropper>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onCropChange: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    await windowShown(canvasElement);
    await expect(canvas.getByRole("group", { name: "Image cropper" })).toHaveAttribute(
      "tabindex",
      "0",
    );
    await waitFor(() => expect(args.onCropChange).toHaveBeenCalled());
  },
};

export const WithControls: Story = {
  args: { withControls: true, aspectRatio: 1 },
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Rotate" }));
    await waitFor(() => expect(shapeOf(canvasElement)).toEqual([0, -1, 1, 0]));
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(shapeOf(canvasElement)).toEqual([1, 0, 0, 1]));
    const slider = canvas.getByRole("slider", { name: "Zoom" });
    slider.focus();
    await userEvent.keyboard("{PageUp}");
    await waitFor(() => expect(shapeOf(canvasElement)).toEqual([2, 0, 0, 2]));
    await expect(slider).toHaveAttribute("aria-valuetext", "2.0×");
  },
};

export const ByTheKeyboard: Story = {
  args: { aspectRatio: 1 },
  play: async ({ canvasElement }) => {
    await windowShown(canvasElement);
    await userEvent.tab();
    await expect(viewportOf(canvasElement)).toHaveFocus();
    await userEvent.keyboard("{+}{+}");
    await waitFor(() => expect(shapeOf(canvasElement)).toEqual([1.2, 0, 0, 1.2]));
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(placeOf(canvasElement)).toEqual([10, 0]));
  },
};

export const Resizable: Story = {
  args: { resizable: true, aspectRatio: 1, withGrid: true },
  play: async ({ canvasElement }) => {
    const shown = await windowShown(canvasElement);
    const { width } = shown.getBoundingClientRect();
    await userEvent.tab();
    await userEvent.keyboard("{[}{[}");
    await waitFor(() => expect(shown.getBoundingClientRect().width).toBeCloseTo(width - 20, 0));
    await expect(shown.querySelectorAll("[data-corner]")).toHaveLength(4);
  },
};

export const NotResizable: Story = {
  args: { resizable: false, aspectRatio: 1 },
  play: async ({ canvasElement }) => {
    const shown = await windowShown(canvasElement);
    await expect(shown.querySelector("[data-corner]")).toBeNull();
  },
};

export const Circle: Story = {
  args: { cropShape: "circle" },
  play: async ({ canvasElement }) => {
    const shown = await windowShown(canvasElement);
    const { width, height } = shown.getBoundingClientRect();
    await expect(width).toBeCloseTo(height, 1);
    await expect(getComputedStyle(shown).borderTopLeftRadius).toBe("50%");
  },
};

export const Wide: Story = {
  args: { aspectRatio: 16 / 9 },
  play: async ({ canvasElement }) => {
    const { width, height } = (await windowShown(canvasElement)).getBoundingClientRect();
    await expect(width / height).toBeCloseTo(16 / 9, 1);
  },
};

export const WithGrid: Story = {
  args: { withGrid: true },
  play: async ({ canvasElement }) => {
    const shown = await windowShown(canvasElement);
    await expect(shown.querySelectorAll("[data-orientation]")).toHaveLength(4);
  },
};

export const FirstZoomRotationAndFlip: Story = {
  args: { defaultZoom: 2, defaultRotation: 90, defaultFlip: { horizontal: true } },
  play: async ({ canvasElement }) => {
    await windowShown(canvasElement);
    await expect(shapeOf(canvasElement)).toEqual([0, -2, -2, 0]);
  },
};

export const HeldByTheApp: Story = {
  args: {
    zoom: 1.5,
    rotation: 15,
    flip: { vertical: true },
    withControls: true,
    onZoomChange: fn(),
    onRotationChange: fn(),
    onFlipChange: fn(),
  },
  play: async ({ args, canvas, canvasElement }) => {
    await windowShown(canvasElement);
    const held = shapeOf(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Rotate" }));
    await userEvent.click(canvas.getByRole("button", { name: "Flip horizontal" }));
    await expect(args.onRotationChange).toHaveBeenCalledWith(-75);
    await expect(args.onFlipChange).toHaveBeenCalledWith({ horizontal: true, vertical: true });
    viewportOf(canvasElement).focus();
    await userEvent.keyboard("{+}");
    await expect(args.onZoomChange).toHaveBeenCalledWith(1.6);
    await expect(shapeOf(canvasElement)).toEqual(held);
  },
};

export const LimitsOfTheZoom: Story = {
  args: { minZoom: 0.5, maxZoom: 2, zoomStep: 0.5, withControls: true },
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    const slider = canvas.getByRole("slider", { name: "Zoom" });
    await expect(slider).toHaveAttribute("aria-valuemin", "0.5");
    await expect(slider).toHaveAttribute("aria-valuemax", "2");
    viewportOf(canvasElement).focus();
    await userEvent.keyboard("{+}{+}{+}");
    await waitFor(() => expect(shapeOf(canvasElement)).toEqual([2, 0, 0, 2]));
  },
};

export const Enabled: Story = {
  args: { disabled: false, withControls: true },
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    await expect(canvas.getByRole("slider")).not.toHaveAttribute("aria-disabled");
    await userEvent.click(canvas.getByRole("button", { name: "Rotate" }));
    await waitFor(() => expect(shapeOf(canvasElement)).toEqual([0, -1, 1, 0]));
  },
};

export const Disabled: Story = {
  args: { disabled: true, withControls: true },
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    await expect(viewportOf(canvasElement)).toHaveAttribute("aria-disabled", "true");
    for (const button of canvas.getAllByRole("button")) await expect(button).toBeDisabled();
    await expect(canvas.getByRole("slider")).toHaveAttribute("aria-disabled", "true");
  },
};

export const FromAnotherSite: Story = {
  args: { crossOrigin: "anonymous" },
  play: async ({ canvasElement }) => {
    await expect(imageOf(canvasElement)).toHaveAttribute("crossorigin", "anonymous");
  },
};

export const FromAnotherSiteWithCookies: Story = {
  args: { crossOrigin: "use-credentials" },
  play: async ({ canvasElement }) => {
    await expect(imageOf(canvasElement)).toHaveAttribute("crossorigin", "use-credentials");
  },
};

export const FromAnotherSiteWithAnEmptyValue: Story = {
  args: { crossOrigin: "" },
  play: async ({ canvasElement }) => {
    await expect(imageOf(canvasElement)).toHaveAttribute("crossorigin", "");
  },
};

export const RectangleWithNothingAdded: Story = {
  args: { cropShape: "rectangle", withGrid: false, withControls: false },
  play: async ({ canvas, canvasElement }) => {
    const shown = await windowShown(canvasElement);
    await expect(getComputedStyle(shown).borderTopLeftRadius).not.toBe("50%");
    await expect(shown.querySelector("[data-orientation]")).toBeNull();
    await expect(canvas.queryByRole("slider")).toBeNull();
  },
};

export const OwnLayout: Story = {
  render: (args) => (
    <ImageCropper {...args}>
      <ImageCropper.Controls />
      <ImageCropper.Viewport aria-label="Your photo">
        <ImageCropper.Image />
      </ImageCropper.Viewport>
    </ImageCropper>
  ),
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    const [rotate] = canvas.getAllByRole("button");
    const viewport = canvas.getByRole("group", { name: "Your photo" });
    await expect(rotate.compareDocumentPosition(viewport)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  },
};

function Exported(props: ImageCropperProps) {
  const controller = createImageCropper({ aspectRatio: 1, cropShape: "circle" });
  const [picture, setPicture] = createSignal<string>();
  const save = async () => {
    setPicture(await controller.getCroppedImage({ output: "dataURL" }));
  };
  return (
    <Stack>
      <ImageCropper {...props} controller={controller} />
      <Group>
        <Button onClick={() => controller.rotateBy(90)}>Turn right</Button>
        <Button onClick={() => controller.setZoom(2)}>Zoom to 2</Button>
        <Button onClick={save}>Save</Button>
      </Group>
      <Text>Zoom {controller.zoom()}</Text>
      <Show when={picture()}>{(src) => <Image src={src()} alt="The crop" w={120} />}</Show>
    </Stack>
  );
}

export const WithAController: Story = {
  render: (args) => <Exported {...args} />,
  play: async ({ canvas, canvasElement }) => {
    await windowShown(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Turn right" }));
    await userEvent.click(canvas.getByRole("button", { name: "Zoom to 2" }));
    await waitFor(() => expect(shapeOf(canvasElement)).toEqual([0, 2, -2, 0]));
    await expect(canvas.getByText("Zoom 2")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const saved = await canvas.findByRole<HTMLImageElement>("img", { name: "The crop" });
    await waitFor(() => expect(saved.naturalWidth).toBe(160));
  },
};

const everyShape = everyValueOf(meta, "cropShape");
export const EveryCropShape: Story = { ...everyShape, play: everyShape.play };
