import { Grid } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Grid.Col,
  argTypes: argTypesOf(Grid.Col),
  args: { span: 6, children: "A column of six" },
  render: (args) => (
    <Grid>
      <Grid.Col {...args} />
      <Grid.Col span="auto">The rest</Grid.Col>
    </Grid>
  ),
} satisfies ComponentMeta<typeof Grid.Col>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const WithoutASpan: Story = {
  args: { span: undefined, children: "No span: the whole row" },
  render: (args) => (
    <Grid columns={24}>
      <Grid.Col {...args} bg="surface" />
      <Grid.Col span={12} bg="surface">
        12 of 24
      </Grid.Col>
      <Grid.Col span={12} bg="surface">
        12 of 24
      </Grid.Col>
    </Grid>
  ),
  play: async ({ canvas }) => {
    const column = canvas.getByText("No span: the whole row");
    await expect(column.getBoundingClientRect().width).toBe(
      column.parentElement?.getBoundingClientRect().width,
    );
  },
};

export const Offset: Story = {
  args: { span: 4, offset: 2 },
};

export const Content: Story = {
  args: { span: "content" },
};

export const OrderedAndAligned: Story = {
  args: { order: 2, align: "flex-end" },
};
