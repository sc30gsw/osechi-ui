import { Box, Container } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Container,
  argTypes: argTypesOf(Container),
  args: { children: "Content held to the container's width" },
} satisfies ComponentMeta<typeof Container>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Small: Story = {
  args: { size: "xs" },
};

export const Fluid: Story = {
  args: { fluid: true },
};

export const EveryStrategy: Story = {
  ...everyValueOf(meta, "strategy"),
  play: everyValueOf(meta, "strategy").play,
};

export const EveryFluid: Story = {
  ...everyValueOf(meta, "fluid"),
  play: everyValueOf(meta, "fluid").play,
};

export const BreaksOutOfTheGrid: Story = {
  args: { strategy: "grid", size: 300, children: undefined },
  render: (args) => (
    <Container {...args} data-testid="container">
      <Box bg="surface-tertiary">Main content</Box>
      <Box data-breakout bg="surface-tertiary" mt="xs">
        As wide as the page
        <Box data-container bg="surface">
          As wide as the main content
        </Box>
      </Box>
    </Container>
  ),
  play: async ({ canvas }) => {
    const sidesOf = (text: string) => {
      const { left, right } = canvas.getByText(text).getBoundingClientRect();
      return [left, right];
    };
    const { left, right } = canvas.getByTestId("container").getBoundingClientRect();
    await expect(sidesOf("As wide as the page")).toEqual([left, right]);
    await expect(sidesOf("As wide as the main content")).toEqual(sidesOf("Main content"));
    await expect(canvas.getByText("Main content").offsetWidth).toBeLessThanOrEqual(300);
  },
};
