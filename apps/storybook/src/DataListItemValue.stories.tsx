import { DataList, type DataListItemValueProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: DataList.ItemValue,
  argTypes: argTypesOf(DataList.ItemValue),
  args: { children: "Paid" },
  render: (args: DataListItemValueProps) => (
    <DataList>
      <DataList.Item>
        <DataList.ItemLabel>Status</DataList.ItemLabel>
        <DataList.ItemValue {...args} />
      </DataList.Item>
    </DataList>
  ),
} satisfies ComponentMeta<typeof DataList.ItemValue>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("term")).toHaveTextContent("Status");
    await expect(canvas.getByRole("definition")).toHaveTextContent("Paid");
  },
};
