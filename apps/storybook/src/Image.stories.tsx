import { Image, type ImageProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const photo =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20160%22%20preserveAspectRatio%3D%22none%22%20width%3D%22320%22%20height%3D%22160%22%3E%3Crect%20width%3D%22320%22%20height%3D%22160%22%20fill%3D%22%23c5f6fa%22%2F%3E%3Ccircle%20cx%3D%22262%22%20cy%3D%2242%22%20r%3D%2220%22%20fill%3D%22%23ffd8a8%22%2F%3E%3Cpath%20d%3D%22M80%2080%20160%2032%20240%2080Z%22%20fill%3D%22%23862e9c%22%2F%3E%3Cpath%20d%3D%22M100%2080h120v60H100z%22%20fill%3D%22%23fff4e6%22%2F%3E%3Cpath%20d%3D%22M146%20100h28v40h-28z%22%20fill%3D%22%23862e9c%22%2F%3E%3C%2Fsvg%3E";

const spare =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22320%22%20height%3D%22160%22%3E%3Crect%20width%3D%22320%22%20height%3D%22160%22%20fill%3D%22%23dee2e6%22%2F%3E%3Cpath%20d%3D%22M130%20100%20155%2065%20175%2090%20187%2076%20205%20100Z%22%20fill%3D%22%23868e96%22%2F%3E%3C%2Fsvg%3E";

const broken = "data:image/png;base64,broken";

const alt = "A tea house";

/** Give every image an `alt`: a text that says what it shows, or an empty one when it only decorates. */
const meta = {
  component: Image,
  argTypes: argTypesOf(Image),
  args: { alt, h: 160, src: photo },
} satisfies ComponentMeta<typeof Image>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const image = canvas.getByRole("img", { name: alt });
    await expect(image).toHaveAttribute("src", photo);
    await expect(image).not.toHaveAttribute("data-fallback");
    await expect(getComputedStyle(image).objectFit).toBe("cover");
  },
};

export const Fit: Story = {
  args: { fit: "contain" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("img")).objectFit).toBe("contain");
  },
};

export const Radius: Story = {
  args: { radius: "xl", w: 320 },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("img")).borderTopLeftRadius).toBe("12px");
  },
};

const onError = fn();

export const FallbackAfterAnError: Story = {
  render: (args: ImageProps) => (
    <Image {...args} src={broken} fallbackSrc={spare} onError={onError} />
  ),
  play: async ({ canvas }) => {
    const image = canvas.getByRole("img", { name: alt });
    await waitFor(() => expect(image).toHaveAttribute("src", spare));
    await expect(image).toHaveAttribute("data-fallback");
    await expect(onError).toHaveBeenCalled();
  },
};

export const FallbackWithoutASource: Story = {
  args: { src: undefined, fallbackSrc: spare },
  play: async ({ canvas }) => {
    const image = canvas.getByRole("img", { name: alt });
    await expect(image).toHaveAttribute("src", spare);
    await expect(image).toHaveAttribute("data-fallback");
  },
};

export const RenderedAsAnImageButton: Story = {
  render: () => (
    <Image component="input" type="image" alt="Open the tea house" src={photo} h={160} w={320} />
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Open the tea house" });
    await expect(button).toHaveAttribute("src", photo);
    await expect(getComputedStyle(button).objectFit).toBe("cover");
  },
};

export const RenderRoot: Story = {
  render: () => (
    <Image h={160} src={photo} renderRoot={(root) => <img {...root} alt={alt} loading="lazy" />} />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: alt })).toHaveAttribute("loading", "lazy");
  },
};

const everyFit = everyValueOf(meta, "fit", {
  alike: [
    {
      values: ["cover", "inherit", "initial", "revert", "revert-layer", "unset"],
      because: {
        kind: "design",
        reason: "a CSS-wide keyword leaves the variable of fit unset, so its default stays",
      },
    },
    {
      values: ["fill", "-moz-initial"],
      because: {
        kind: "design",
        reason:
          "-moz-initial leaves object-fit at its initial value, in an engine that reads it too",
      },
    },
  ],
});
export const EveryFit: Story = { ...everyFit, play: everyFit.play };
