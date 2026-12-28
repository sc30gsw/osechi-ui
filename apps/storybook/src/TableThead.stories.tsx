import { Table, type TableTheadProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Table.Thead,
  argTypes: argTypesOf(Table.Thead),
  args: {},
  render: (args: TableTheadProps) => (
    <Table>
      <Table.Thead {...args} data-testid="shown">
        <Table.Tr>
          <Table.Th>Crop</Table.Th>
          <Table.Th>Sown</Table.Th>
          <Table.Th>Kilograms</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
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
} satisfies ComponentMeta<typeof Table.Thead>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("shown").localName).toBe("thead");
  },
};
