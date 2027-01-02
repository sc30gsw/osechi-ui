import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridFiltersScene } from "#/data-grid-filters-scene.tsx";

const meta = {
  component: DataGrid.ClearFilters,
  argTypes: argTypesOf(DataGrid.ClearFilters),
  render: (args) => (
    <DataGridFiltersScene filters={[{ id: "floor", value: ["First"] }]}>
      <DataGrid.ClearFilters {...args} />
    </DataGridFiltersScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.ClearFilters>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const TakesEveryFilterAway: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelectorAll("tbody tr")).toHaveLength(2);
    await userEvent.click(canvas.getByRole("button", { name: "Clear filters" }));
    await expect(canvasElement.querySelectorAll("tbody tr")).toHaveLength(4);
    await expect(canvas.queryByRole("button", { name: "Clear filters" })).toBeNull();
  },
};

export const WithAText: Story = {
  args: { children: "Show every room" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Show every room" })).toBeVisible();
  },
};
