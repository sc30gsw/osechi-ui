import { Table, type TableTrProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Table.Tr,
  argTypes: argTypesOf(Table.Tr),
  args: {},
  render: (args: TableTrProps) => (
    <Table>
      <Table.Tbody>
        <Table.Tr {...args} data-testid="shown">
          <Table.Td>Basil</Table.Td>
          <Table.Td>3 March</Table.Td>
        </Table.Tr>
        <Table.Tr>
          <Table.Td>Mint</Table.Td>
          <Table.Td>24 March</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
} satisfies ComponentMeta<typeof Table.Tr>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("shown").localName).toBe("tr");
  },
};
