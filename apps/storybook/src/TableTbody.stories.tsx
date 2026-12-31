import { Table, type TableTbodyProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Table.Tbody,
  argTypes: argTypesOf(Table.Tbody),
  args: {},
  render: (args: TableTbodyProps) => (
    <Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Crop</Table.Th>
          <Table.Th>Sown</Table.Th>
          <Table.Th>Kilograms</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody {...args} data-testid="shown">
        <Table.Tr>
          <Table.Td>Basil</Table.Td>
          <Table.Td>3 March</Table.Td>
          <Table.Td>1.1</Table.Td>
        </Table.Tr>
        <Table.Tr>
          <Table.Td>Carrot</Table.Td>
          <Table.Td>10 March</Table.Td>
          <Table.Td>11.4</Table.Td>
        </Table.Tr>
        <Table.Tr>
          <Table.Td>Mint</Table.Td>
          <Table.Td>24 March</Table.Td>
          <Table.Td>2.6</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
} satisfies ComponentMeta<typeof Table.Tbody>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("shown").localName).toBe("tbody");
  },
};
