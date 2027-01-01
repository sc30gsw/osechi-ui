import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridScene } from "#/data-grid-scene.tsx";

const meta = {
  component: DataGrid.RowCount,
  argTypes: argTypesOf(DataGrid.RowCount),
  render: (args) => (
    <DataGridScene>
      <DataGrid.RowCount {...args} />
    </DataGridScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.RowCount>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const CountsTheRows: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("3 rows")).toBeVisible();
  },
};
