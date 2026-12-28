import { Table, type TableDataRendererProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Table.DataRenderer,
  argTypes: argTypesOf(Table.DataRenderer),
  args: {
    data: {
      caption: "What grows in the garden",
      head: ["Crop", "Sown"],
      body: [
        ["Basil", "3 March"],
        ["Mint", "24 March"],
      ],
    },
  },
  render: (args: TableDataRendererProps) => (
    <Table>
      <Table.DataRenderer {...args} />
    </Table>
  ),
} satisfies ComponentMeta<typeof Table.DataRenderer>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table", { name: "What grows in the garden" })).toBeVisible();
    await expect(canvas.getAllByRole("row")).toHaveLength(3);
  },
};
