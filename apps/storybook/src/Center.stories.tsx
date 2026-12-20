import { Center } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Center,
  argTypes: argTypesOf(Center),
  args: { children: "Centred content", h: 120 },
} satisfies ComponentMeta<typeof Center>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Inline: Story = {
  args: { inline: true },
};

export const AsASpan: Story = {
  render: () => (
    <Center component="span" inline>
      Centred in a span
    </Center>
  ),
};

export const RenderedAsALink: Story = {
  render: () => (
    <Center inline renderRoot={(root) => <a href="#centred-link" {...root} />}>
      A centred link
    </Center>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "A centred link" })).toHaveAttribute(
      "data-inline",
      "true",
    );
  },
};

export const EveryInline: Story = {
  ...everyValueOf(meta, "inline"),
  play: everyValueOf(meta, "inline").play,
};
