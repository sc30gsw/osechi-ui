import { DataList, type DataListItemProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: DataList.Item,
  argTypes: argTypesOf(DataList.Item),
  render: (args: DataListItemProps) => (
    <DataList>
      <DataList.Item {...args}>
        <DataList.ItemLabel>Status</DataList.ItemLabel>
        <DataList.ItemValue>Paid</DataList.ItemValue>
      </DataList.Item>
    </DataList>
  ),
} satisfies ComponentMeta<typeof DataList.Item>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("term")).toHaveTextContent("Status");
    await expect(canvas.getByRole("definition")).toHaveTextContent("Paid");
  },
};
