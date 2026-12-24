import { Box, Paper, type PaperProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Paper,
  argTypes: argTypesOf(Paper),
  args: { p: "md", children: "Your order is on its way." },
  render: (args: PaperProps) => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Paper {...args} data-testid="paper" />
    </Box>
  ),
} satisfies ComponentMeta<typeof Paper>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const paper = canvas.getByTestId("paper");
    await expect(getComputedStyle(paper).boxShadow).toBe("none");
    await expect(paper).not.toHaveAttribute("data-with-border");
  },
};

export const Shadow: Story = {
  args: { shadow: "md" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("paper")).boxShadow).not.toBe("none");
  },
};

export const Radius: Story = {
  args: { radius: "0 0 1rem 1rem" },
  play: async ({ canvas }) => {
    const style = getComputedStyle(canvas.getByTestId("paper"));
    await expect(style.borderTopLeftRadius).toBe("0px");
    await expect(style.borderBottomLeftRadius).toBe("16px");
  },
};

export const WithBorder: Story = {
  args: { withBorder: true },
  play: async ({ canvas }) => {
    const paper = canvas.getByTestId("paper");
    await expect(paper).toHaveAttribute("data-with-border");
    await expect(getComputedStyle(paper).borderTopWidth).toBe("1px");
  },
};

export const Nested: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Paper p="md" shadow="md" withBorder>
        Order 1024
        <Paper data-testid="inner" p="md">
          Two boxes of tea
        </Paper>
      </Paper>
    </Box>
  ),
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("inner")).boxShadow).toBe("none");
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Paper component="a" href="#order" p="md">
        See your order
      </Paper>
    </Box>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "See your order" });
    await expect(link).toHaveAttribute("href", "#order");
  },
};

export const RenderRoot: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Paper p="md" renderRoot={(root) => <article aria-label="Order 1024" {...root} />}>
        Two boxes of tea
      </Paper>
    </Box>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("article", { name: "Order 1024" })).toHaveTextContent(
      "Two boxes of tea",
    );
  },
};

export const EveryWithBorder: Story = {
  ...everyValueOf(meta, "withBorder"),
  play: everyValueOf(meta, "withBorder").play,
};
