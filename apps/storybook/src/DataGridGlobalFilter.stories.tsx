import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridScene } from "#/data-grid-scene.tsx";

const meta = {
  component: DataGrid.GlobalFilter,
  argTypes: argTypesOf(DataGrid.GlobalFilter),
  render: (args) => (
    <DataGridScene>
      <DataGrid.GlobalFilter {...args} />
    </DataGridScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.GlobalFilter>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const SearchesEveryRow: Story = {
  args: { placeholder: "Find a plan", textInputProps: { size: "xs" } },
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Find a plan" }), "studio");
    await expect(canvas.getByRole("cell", { name: "Studio" })).toBeVisible();
    await expect(canvas.queryByRole("cell", { name: "Solo" })).toBeNull();
  },
};

export const WithALabelOfItsOwn: Story = {
  args: { textInputProps: { label: "Plans to show" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Plans to show" })).toBeVisible();
  },
};
