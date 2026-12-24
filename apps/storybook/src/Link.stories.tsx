import { Link, Text } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { textWrapsAlike } from "#/text-wrap-values.ts";

const label = "Read the order guide";

/** A link in the text. For a link that looks like a button, use `<Button component="a" href="...">`. */
const meta = {
  component: Link,
  argTypes: argTypesOf(Link),
  args: { children: label, href: "#order-guide" },
} satisfies ComponentMeta<typeof Link>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: label });
    await expect(link).toHaveAttribute("href", "#order-guide");
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline");
  },
};

export const InsideAParagraph: Story = {
  render: () => (
    <Text size="xl" maw={320}>
      Before you order, <Link href="#order-guide">read the order guide</Link>, which lists the
      dishes of each box.
    </Text>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "read the order guide" });
    await expect(getComputedStyle(link).fontSize).toBe("20px");
    await expect(getComputedStyle(link).display).toBe("inline");
  },
};

export const Gradient: Story = {
  args: {
    variant: "gradient",
    gradient: { from: "red.8", to: "blue.8", deg: 90 },
    size: "xl",
    fw: 700,
  },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: label });
    await expect(getComputedStyle(link).backgroundClip).toBe("text");
    await expect(getComputedStyle(link).textDecorationLine).toBe("none");
  },
};

export const LineClamp: Story = {
  args: {
    lineClamp: 2,
    maw: 200,
    children: "Read the order guide, which lists the dishes of each box and the day it arrives",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link").getBoundingClientRect().height).toBe(48);
  },
};

export const RenderedAsAButton: Story = {
  render: () => (
    <Link component="button" type="button">
      Show the order guide
    </Link>
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Show the order guide" });
    await expect(getComputedStyle(button).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  },
};

export const RenderedByAFunction: Story = {
  render: () => (
    <Link renderRoot={(root) => <a {...root} href="#order-guide" />}>Read the order guide</Link>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: label });
    await expect(getComputedStyle(link).fontWeight).toBe("500");
  },
};

export const EveryInherit: Story = {
  ...everyValueOf(meta, "inherit"),
  play: everyValueOf(meta, "inherit").play,
};

export const EveryInline: Story = {
  ...everyValueOf(meta, "inline"),
  play: everyValueOf(meta, "inline").play,
};

const everyTextWrap = everyValueOf(meta, "textWrap", { alike: textWrapsAlike });

export const EveryTextWrap: Story = { ...everyTextWrap, play: everyTextWrap.play };

const everyTruncate = everyValueOf(meta, "truncate", {
  alike: [
    {
      values: ["end", "true"],
      because: { kind: "design", reason: "true cuts the text at its end" },
    },
  ],
});

export const EveryTruncate: Story = { ...everyTruncate, play: everyTruncate.play };

const everyUnderline = everyValueOf(meta, "underline", {
  alike: [
    {
      values: ["always", "not-hover"],
      because: { kind: "design", reason: "they differ only under the pointer" },
    },
    {
      values: ["hover", "never"],
      because: { kind: "design", reason: "they differ only under the pointer" },
    },
  ],
});

export const EveryUnderline: Story = { ...everyUnderline, play: everyUnderline.play };

export const EveryVariant: Story = {
  ...everyValueOf(meta, "variant"),
  play: everyValueOf(meta, "variant").play,
};
