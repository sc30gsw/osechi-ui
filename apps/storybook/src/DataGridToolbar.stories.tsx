import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridScene } from "#/data-grid-scene.tsx";

const meta = {
  component: DataGrid.Toolbar,
  argTypes: argTypesOf(DataGrid.Toolbar),
  render: (args) => (
    <DataGridScene>
      <DataGrid.Toolbar {...args} />
    </DataGridScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.Toolbar>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const HoldsTheSearch: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Search..." })).toBeVisible();
  },
};

export const HoldsWhatItIsGiven: Story = {
  args: { children: "Plans of this year" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Plans of this year")).toBeVisible();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};
