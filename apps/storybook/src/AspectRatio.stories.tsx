import { AspectRatio } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const landscape = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><path fill="#4a90e2" d="M0 0h480v360H0z"/><circle cx="240" cy="150" r="70" fill="#f5c542"/><path fill="#3fae8c" d="M0 360V260l140-70 120 80 100-50 120 60v80z"/></svg>',
)}`;

const meta = {
  component: AspectRatio,
  argTypes: argTypesOf(AspectRatio),
  args: { ratio: 2, w: 240 },
  render: (args) => (
    <AspectRatio {...args}>
      <img src={landscape} alt="Hills under a yellow sun" />
    </AspectRatio>
  ),
} satisfies ComponentMeta<typeof AspectRatio>;

export default meta;

type Story = ComponentStory<typeof meta>;

const sizeOf = (element: HTMLElement) => {
  const { width, height } = element.getBoundingClientRect();
  return [width, Math.round(height)];
};

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(sizeOf(canvas.getByRole("img"))).toEqual([240, 120]);
  },
};

export const Square: Story = {
  args: { ratio: undefined },
  play: async ({ canvas }) => {
    await expect(sizeOf(canvas.getByRole("img"))).toEqual([240, 240]);
  },
};

export const SeveralInARow: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", width: "528px" }}>
      <AspectRatio ratio={16 / 9} flex={1}>
        <img src={landscape} alt="First hills" />
      </AspectRatio>
      <AspectRatio ratio={16 / 9} flex={1}>
        <img src={landscape} alt="Second hills" />
      </AspectRatio>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("img").map(sizeOf)).toEqual([
      [256, 144],
      [256, 144],
    ]);
  },
};

export const ChildKeepsItsOwnStyle: Story = {
  render: (args) => (
    <AspectRatio {...args}>
      <img
        src={landscape}
        alt="Hills under a yellow sun"
        style={{ "aspect-ratio": "1", width: "100px" }}
      />
    </AspectRatio>
  ),
  play: async ({ canvas }) => {
    await expect(sizeOf(canvas.getByRole("img"))).toEqual([100, 100]);
  },
};

export const Unstyled: Story = {
  args: { unstyled: true },
  play: async ({ canvas }) => {
    await expect(sizeOf(canvas.getByRole("img"))).toEqual([480, 360]);
  },
};
