import { DataList, type DataListItemLabelProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: DataList.ItemLabel,
  argTypes: argTypesOf(DataList.ItemLabel),
  args: { children: "Status" },
  render: (args: DataListItemLabelProps) => (
    <DataList>
      <DataList.Item>
        <DataList.ItemLabel {...args} />
        <DataList.ItemValue>Paid</DataList.ItemValue>
      </DataList.Item>
    </DataList>
  ),
} satisfies ComponentMeta<typeof DataList.ItemLabel>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("term")).toHaveTextContent("Status");
    await expect(canvas.getByRole("definition")).toHaveTextContent("Paid");
  },
};
