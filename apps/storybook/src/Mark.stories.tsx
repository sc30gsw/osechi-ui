import { Box, Group, Mark, Stack } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Mark,
  argTypes: argTypesOf(Mark),
  args: { children: "marked text" },
  render: (args) => (
    <p>
      A sentence with <Mark {...args} /> in it.
    </p>
  ),
} satisfies ComponentMeta<typeof Mark>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("marked text").localName).toBe("mark");
  },
};

export const Colors: Story = {
  render: () => (
    <Group>
      <Mark>Yellow, the default</Mark>
      <Mark color="teal">A palette</Mark>
      <Mark color="orange.9">A palette's shade</Mark>
      <Mark color="#000080">A dark CSS colour</Mark>
      <Mark color="#f0ff00">A light CSS colour</Mark>
    </Group>
  ),
  play: async ({ canvas }) => {
    const textOn = (label: string) => getComputedStyle(canvas.getByText(label)).color;
    await expect(getComputedStyle(canvas.getByText("A dark CSS colour")).backgroundColor).toBe(
      "rgb(0, 0, 128)",
    );
    await expect(textOn("A dark CSS colour")).toBe("color(srgb-linear 1 1 1)");
    await expect(textOn("A light CSS colour")).toBe("color(srgb-linear 0 0 0)");
  },
};

export const Schemes: Story = {
  render: (args) => (
    <Stack>
      {(["light", "dark"] as const).map((scheme) => (
        <Box
          data-osechi-color-scheme={scheme}
          bg="var(--osechi-color-body)"
          c="var(--osechi-color-text)"
          p="md"
        >
          The {scheme} scheme with <Mark color={args.color}>{`${scheme} mark`}</Mark> in it.
        </Box>
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    const backgroundOf = (label: string) =>
      getComputedStyle(canvas.getByText(label)).backgroundColor;
    await expect(backgroundOf("light mark")).not.toBe(backgroundOf("dark mark"));
    await expect(getComputedStyle(canvas.getByText("dark mark")).color).toBe(
      "color(srgb-linear 1 1 1)",
    );
  },
};

export const WrapsOverLines: Story = {
  args: { children: "marked text that is long enough to go on over the next line" },
  render: (args) => (
    <Box component="p" w={220}>
      A sentence with <Mark {...args} /> in it.
    </Box>
  ),
  play: async ({ canvas }) => {
    const marked = canvas.getByText(/^marked text/u);
    await expect(marked.getClientRects().length).toBeGreaterThan(1);
  },
};

export const Unstyled: Story = { args: { unstyled: true, color: "teal" } };
