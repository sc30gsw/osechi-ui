import { Table, type TableTdProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Table.Td,
  argTypes: argTypesOf(Table.Td),
  args: { children: "Basil" },
  render: (args: TableTdProps) => (
    <Table>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td {...args} data-testid="shown" />
          <Table.Td>3 March</Table.Td>
        </Table.Tr>
        <Table.Tr>
          <Table.Td>Mint</Table.Td>
          <Table.Td>24 March</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
} satisfies ComponentMeta<typeof Table.Td>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("shown").localName).toBe("td");
  },
};
