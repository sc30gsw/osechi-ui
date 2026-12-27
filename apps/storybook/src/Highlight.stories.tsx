import { Highlight } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { textWrapsAlike } from "#/text-wrap-values.ts";

const sentence =
  "Osechi is served in stacked boxes at the New Year. Each osechi dish stands for a wish.";

const meta = {
  component: Highlight,
  argTypes: argTypesOf(Highlight),
  args: { children: sentence, highlight: "osechi" },
} satisfies ComponentMeta<typeof Highlight>;

export default meta;

type Story = ComponentStory<typeof meta>;

const marksIn = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll("mark")].map((mark) => mark.textContent);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(marksIn(canvasElement)).toEqual(["Osechi", "osechi"]);
  },
};

export const SeveralTerms: Story = {
  args: { highlight: ["stacked", "wish"] },
  play: async ({ canvasElement }) => {
    await expect(marksIn(canvasElement)).toEqual(["stacked", "wish"]);
  },
};

export const ColorOfEachTerm: Story = {
  args: {
    children: "The build has 2 errors and 5 warnings, and 40 tests passed.",
    highlight: [
      { text: "errors", color: "red" },
      { text: "warnings", color: "orange" },
      { text: "passed", color: "green" },
    ],
  },
  play: async ({ canvasElement }) => {
    const colours = [...canvasElement.querySelectorAll("mark")].map(
      (mark) => getComputedStyle(mark).backgroundColor,
    );
    await expect(new Set(colours).size).toBe(3);
  },
};

export const Color: Story = { args: { color: "teal" } };

export const HighlightStyles: Story = {
  args: { highlightStyles: { "font-weight": "700", "text-decoration-line": "underline" } },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("Osechi")).fontWeight).toBe("700");
  },
};

const matches = "Café or cafe? The cafes know.";

export const WholeWord: Story = {
  args: { children: matches, highlight: "cafe", wholeWord: true },
  play: async ({ canvasElement }) => {
    await expect(marksIn(canvasElement)).toEqual(["Café", "cafe"]);
  },
};

export const SameCase: Story = {
  args: { children: matches, highlight: "cafe", caseInsensitive: false },
  play: async ({ canvasElement }) => {
    await expect(marksIn(canvasElement)).toEqual(["cafe", "cafe"]);
  },
};

export const SameAccents: Story = {
  args: { children: matches, highlight: "cafe", accentInsensitive: false },
  play: async ({ canvasElement }) => {
    await expect(marksIn(canvasElement)).toEqual(["cafe", "cafe"]);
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
    const mark = getComputedStyle(canvas.getByText("Osechi"));
    await expect(mark.webkitTextFillColor).toBe(mark.color);
  },
};

export const LineClamp: Story = {
  args: { lineClamp: 2, maw: 220 },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector(".osechi-Highlight-root");
    await expect(root?.getBoundingClientRect().height).toBe(48);
  },
};

export const AsALink: Story = {
  render: () => (
    <Highlight component="a" href="#as-a-link" highlight="osechi">
      {sentence}
    </Highlight>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("link")).toHaveTextContent(sentence);
    await expect(marksIn(canvasElement)).toEqual(["Osechi", "osechi"]);
  },
};

export const RenderedAsAHeading: Story = {
  render: (args) => <Highlight {...args} renderRoot={(root) => <h2 {...root} />} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("heading")).toHaveTextContent(sentence);
    await expect(marksIn(canvasElement)).toEqual(["Osechi", "osechi"]);
  },
};

export const Unstyled: Story = { args: { unstyled: true } };

const everyWholeWord = everyValueOf(meta, "wholeWord", {
  args: { children: matches, highlight: "cafe" },
});

export const EveryWholeWord: Story = { ...everyWholeWord, play: everyWholeWord.play };

const everyCaseInsensitive = everyValueOf(meta, "caseInsensitive");

export const EveryCaseInsensitive: Story = {
  ...everyCaseInsensitive,
  play: everyCaseInsensitive.play,
};

const everyAccentInsensitive = everyValueOf(meta, "accentInsensitive", {
  args: { children: matches, highlight: "cafe" },
});

export const EveryAccentInsensitive: Story = {
  ...everyAccentInsensitive,
  play: everyAccentInsensitive.play,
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

const everyTextWrap = everyValueOf(meta, "textWrap", {
  args: { maw: 320 },
  alike: textWrapsAlike,
});

export const EveryTextWrap: Story = { ...everyTextWrap, play: everyTextWrap.play };

const everyTruncate = everyValueOf(meta, "truncate", {
  args: { maw: 320 },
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
