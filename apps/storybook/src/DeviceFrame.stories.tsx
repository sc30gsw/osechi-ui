import { Box, Stack, Text, Title } from "@osechi/core";
import { DeviceFrame } from "@osechi/animated";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { LockScreen } from "#/lock-screen.tsx";
import nightSky from "#/night-sky.webp";

const meta = {
  component: DeviceFrame,
  argTypes: argTypesOf(DeviceFrame),
  args: { w: 240 },
  render: (args) => (
    <DeviceFrame {...args}>
      <img src={nightSky} alt="A snowy peak under the stars" />
    </DeviceFrame>
  ),
} satisfies ComponentMeta<typeof DeviceFrame>;

export default meta;

type Story = ComponentStory<typeof meta>;

const sizeOf = (element: Element | null) => {
  if (element === null) throw new Error("the element is not on the page");
  const { width, height } = element.getBoundingClientRect();
  return [Math.round(width), Math.round(height)];
};

const frameIn = (root: ParentNode) => root.querySelector(".osechi-DeviceFrame-frame");

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { device: "phone", orientation: "portrait", camera: "dot" },
  play: async ({ canvas, canvasElement }) => {
    await expect(sizeOf(frameIn(canvasElement))).toEqual([236, 498]);
    await expect(canvas.getByRole("img")).toHaveStyle({ objectFit: "cover" });
  },
};

export const APhoneInUse: Story = {
  args: { camera: "pill", w: 360 },
  render: (args) => (
    <DeviceFrame {...args}>
      <LockScreen />
    </DeviceFrame>
  ),
  play: async ({ canvas, userEvent }) => {
    const torch = canvas.getByRole("button", { name: "Torch" });
    await userEvent.click(torch);
    await expect(torch).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(torch);
    await expect(torch).toHaveAttribute("aria-pressed", "false");
  },
};

export const Android: Story = {
  args: { device: "android", w: 360 },
  render: APhoneInUse.render,
  play: async ({ canvas, canvasElement }) => {
    await expect(sizeOf(frameIn(canvasElement))).toEqual([354, 747]);
    await expect(canvas.getByRole("button", { name: "Torch" })).toBeVisible();
  },
};

export const Landscape: Story = {
  args: { orientation: "landscape", camera: "pill", w: 480 },
  play: async ({ canvasElement }) => {
    await expect(sizeOf(frameIn(canvasElement))).toEqual([480, 227]);
  },
};

export const Tablet: Story = {
  args: { device: "tablet", w: 360 },
  play: async ({ canvasElement }) => {
    await expect(sizeOf(frameIn(canvasElement))).toEqual([354, 472]);
  },
};

export const Browser: Story = {
  args: { device: "browser", address: "example.com/hills", w: 560 },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("example.com/hills")).toBeVisible();
    await expect(sizeOf(frameIn(canvasElement))).toEqual([560, 350]);
  },
};

export const LiveContent: Story = {
  args: { attributes: { screen: { tabindex: 0, role: "region", "aria-label": "Messages" } } },
  render: (args) => (
    <DeviceFrame {...args}>
      <Stack p="md" pt={48} gap="sm">
        <Title order={2} size="h4">
          Messages
        </Title>
        {["Hana", "Ren", "Yui", "Sora", "Aoi", "Haru"].map((name) => (
          <Box bg="surface" p="sm">
            <Text fw={500}>{name}</Text>
            <Text size="sm">See you at the station.</Text>
          </Box>
        ))}
      </Stack>
    </DeviceFrame>
  ),
  play: async ({ canvas }) => {
    const screen = canvas.getByRole("region", { name: "Messages" });
    screen.scrollTop = 80;
    await expect(screen.scrollTop).toBe(80);
    screen.scrollTop = 0;
  },
};

export const DarkOnALightPage: Story = {
  args: { ...LiveContent.args, colorScheme: "dark" },
  render: LiveContent.render,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region")).toHaveStyle({ colorScheme: "dark" });
  },
};

const everyDevice = everyValueOf(meta, "device", {
  observe: {
    name: "the shape and the corners of its frame",
    of: (container) => {
      const frame = frameIn(container);
      if (frame === null) return [[]];
      return [[...sizeOf(frame).map(String), getComputedStyle(frame).borderTopLeftRadius]];
    },
  },
});
export const EveryDevice: Story = { ...everyDevice, play: everyDevice.play };

const everyCamera = everyValueOf(meta, "camera", {
  observe: {
    name: "the size of its camera",
    of: (container) => {
      const camera = container.querySelector(".osechi-DeviceFrame-camera");
      return [camera === null ? [] : sizeOf(camera).map(String)];
    },
  },
});
export const EveryCamera: Story = { ...everyCamera, play: everyCamera.play };

const everyColorScheme = everyValueOf(meta, "colorScheme", {
  observe: {
    name: "the scheme of its frame",
    of: (container) => {
      const frame = frameIn(container);
      return [frame === null ? [] : [getComputedStyle(frame).colorScheme]];
    },
  },
});
export const EveryColorScheme: Story = { ...everyColorScheme, play: everyColorScheme.play };
