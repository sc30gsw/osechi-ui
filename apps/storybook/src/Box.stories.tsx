import { Box } from "@solix/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Box,
  argTypes: argTypesOf(Box),
  args: { children: "Content of a box", p: "md" },
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const AsASection: Story = {
  render: (args) => (
    <Box component="section" aria-label="A section box" {...args}>
      Content of a section
    </Box>
  ),
};

export const RenderRoot: Story = {
  render: (args) => (
    <Box {...args} renderRoot={(root) => <a href="#render-root" {...root} />}>
      A link renderRoot renders
    </Box>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "A link renderRoot renders" });
    await expect(link).toHaveAttribute("href", "#render-root");
    await expect(link).toHaveClass("solix-Box-root");
  },
};
