import { Blockquote, Stack } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { textWrapsAlike } from "#/text-wrap-values.ts";

const quote = "A meal shared in a new year is a wish for the whole of it.";

const meta = {
  component: Blockquote,
  argTypes: argTypesOf(Blockquote),
  args: { children: quote, cite: "A cook in Kyoto", maw: 360 },
} satisfies ComponentMeta<typeof Blockquote>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(quote).localName).toBe("blockquote");
    await expect(canvas.getByText("A cook in Kyoto").localName).toBe("cite");
  },
};

export const WithAnIcon: Story = {
  args: { icon: "❝" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("❝")).toHaveAttribute("aria-hidden", "true");
  },
};

export const IconPositions: Story = {
  render: (args) => (
    <Stack>
      <Blockquote {...args} icon="❝" iconPosition="start" />
      <Blockquote {...args} icon="❝" iconPosition="line" />
      <Blockquote {...args} icon="❝" iconPosition="top" />
    </Stack>
  ),
  play: async ({ canvas }) => {
    const [start, line, top] = canvas
      .getAllByText(quote)
      .map((quoted) => quoted.getBoundingClientRect().height);
    await expect(line).toBe(start);
    await expect(top).toBeGreaterThan(Number(start));
  },
};

export const IconSizes: Story = {
  render: (args) => (
    <Stack>
      <Blockquote {...args} icon="❝" />
      <Blockquote {...args} icon="❝" iconSize={48} />
    </Stack>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("❝").map((icon) => icon.clientHeight)).toEqual([24, 48]);
  },
};

export const Colors: Story = {
  render: (args) => (
    <Stack>
      <Blockquote {...args} icon="❝" />
      <Blockquote {...args} icon="❝" color="red" />
      <Blockquote {...args} icon="❝" color="gray.5" />
      <Blockquote {...args} icon="❝" color="oklch(0.6 0.15 300)" />
    </Stack>
  ),
};

export const BalancedLines: Story = { args: { textWrap: "balance" } };

const everyTextWrap = everyValueOf(meta, "textWrap", { alike: textWrapsAlike });

export const EveryTextWrap: Story = { ...everyTextWrap, play: everyTextWrap.play };

export const Unstyled: Story = { args: { icon: "❝", unstyled: true } };
