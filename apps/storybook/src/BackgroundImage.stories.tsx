import { BackgroundImage, Text } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const picture =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20160%22%20width%3D%22320%22%20height%3D%22160%22%3E%3Crect%20width%3D%22320%22%20height%3D%22160%22%20fill%3D%22%23c5f6fa%22%2F%3E%3Ccircle%20cx%3D%22262%22%20cy%3D%2242%22%20r%3D%2220%22%20fill%3D%22%23ffd8a8%22%2F%3E%3Cpath%20d%3D%22M80%2080%20160%2032%20240%2080Z%22%20fill%3D%22%23862e9c%22%2F%3E%3Cpath%20d%3D%22M100%2080h120v60H100z%22%20fill%3D%22%23fff4e6%22%2F%3E%3Cpath%20d%3D%22M146%20100h28v40h-28z%22%20fill%3D%22%23862e9c%22%2F%3E%3C%2Fsvg%3E";

const text = "The tea house is open.";

/** The library cannot know the colours of the picture. Choose a text colour that reads on it, or give the text a background of its own. */
const meta = {
  component: BackgroundImage,
  argTypes: argTypesOf(BackgroundImage),
  args: { src: picture, h: 160, p: "md", children: text },
} satisfies ComponentMeta<typeof BackgroundImage>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const style = getComputedStyle(canvas.getByText(text));
    await expect(style.backgroundImage).toBe(`url("${picture}")`);
    await expect(style.backgroundSize).toBe("cover");
  },
};

export const Radius: Story = {
  args: { radius: "xl" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText(text)).borderTopLeftRadius).toBe("12px");
  },
};

export const ColourWhileThePictureLoads: Story = {
  args: { bg: "#c5f6fa" },
  play: async ({ canvas }) => {
    const style = getComputedStyle(canvas.getByText(text));
    await expect(style.backgroundColor).toBe("rgb(197, 246, 250)");
    await expect(style.backgroundImage).toBe(`url("${picture}")`);
    await expect(style.backgroundSize).toBe("cover");
  },
};

export const PictureWithAName: Story = {
  render: () => (
    <BackgroundImage src={picture} role="img" aria-label="A tea house on a clear day" h={160} />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "A tea house on a clear day" })).toBeVisible();
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <BackgroundImage component="a" href="#tables" src={picture} h={160} p="md">
      <Text span px="xs" bg="var(--osechi-color-surface)">
        Book a table
      </Text>
    </BackgroundImage>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Book a table" });
    await expect(link).toHaveAttribute("href", "#tables");
    await expect(getComputedStyle(link).textDecorationLine).toBe("none");
  },
};

export const RenderRoot: Story = {
  render: () => (
    <BackgroundImage
      src={picture}
      h={160}
      p="md"
      renderRoot={(root) => <article aria-label="Tea house" {...root} />}
    >
      {text}
    </BackgroundImage>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("article", { name: "Tea house" })).toHaveTextContent(text);
  },
};
