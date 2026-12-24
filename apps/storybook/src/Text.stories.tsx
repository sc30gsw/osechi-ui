import { Text } from "@osechi/core";
import { For } from "solid-js";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { textWrapsAlike } from "#/text-wrap-values.ts";

const sentence =
  "Osechi is served in stacked boxes at the New Year, and each dish in them stands for a wish for the year to come.";

const meta = {
  component: Text,
  argTypes: argTypesOf(Text),
  args: { children: sentence, maw: 320 },
} satisfies ComponentMeta<typeof Text>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const text = canvas.getByText(sentence);
    await expect(text.localName).toBe("p");
    await expect(getComputedStyle(text).lineHeight).toBe("24px");
  },
};

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export const Sizes: Story = {
  render: () => <For each={sizes}>{(size) => <Text size={size}>Text of size {size}</Text>}</For>,
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("Text of size xs")).fontSize).toBe("12px");
    await expect(getComputedStyle(canvas.getByText("Text of size xl")).fontSize).toBe("20px");
  },
};

export const LineClamp: Story = {
  args: { lineClamp: 2 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(sentence).getBoundingClientRect().height).toBe(48);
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
    await expect(getComputedStyle(canvas.getByText(sentence)).backgroundClip).toBe("text");
  },
};

export const InsideAParagraph: Story = {
  render: () => (
    <Text size="xl">
      A{" "}
      <Text span fw={700}>
        bold span
      </Text>{" "}
      takes the size of the text around it.
    </Text>
  ),
  play: async ({ canvas }) => {
    const inner = canvas.getByText("bold span");
    await expect(inner.localName).toBe("span");
    await expect(getComputedStyle(inner).fontSize).toBe("20px");
  },
};

export const AsALink: Story = {
  render: () => (
    <Text component="a" href="#text-link">
      Text on a link
    </Text>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Text on a link" })).toHaveAttribute(
      "href",
      "#text-link",
    );
  },
};

export const RenderedAsAHeading: Story = {
  render: () => <Text renderRoot={(root) => <h2 {...root} />}>Text on a heading</Text>,
  play: async ({ canvas }) => {
    const heading = canvas.getByRole("heading", { name: "Text on a heading" });
    await expect(getComputedStyle(heading).fontWeight).toBe("400");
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

export const EverySpan: Story = {
  ...everyValueOf(meta, "span"),
  play: everyValueOf(meta, "span").play,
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

export const EveryVariant: Story = {
  ...everyValueOf(meta, "variant"),
  play: everyValueOf(meta, "variant").play,
};
