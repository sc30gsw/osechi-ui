import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridScene } from "#/data-grid-scene.tsx";

const meta = {
  component: DataGrid.ClearSelection,
  argTypes: argTypesOf(DataGrid.ClearSelection),
  render: (args) => (
    <DataGridScene selected={["solo"]}>
      <DataGrid.ClearSelection {...args} />
    </DataGridScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.ClearSelection>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const SelectsNoRowAnyMore: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Clear selection" }));
    await expect(canvas.queryByRole("button", { name: "Clear selection" })).toBeNull();
    await expect(canvas.getByRole("checkbox", { name: "Select all rows" })).not.toBeChecked();
  },
};

export const WithAText: Story = {
  args: { children: "Choose none" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Choose none" })).toBeVisible();
  },
};
