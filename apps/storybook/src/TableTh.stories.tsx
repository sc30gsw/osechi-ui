import { Table, type TableThProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Table.Th,
  argTypes: argTypesOf(Table.Th),
  args: { children: "Crop", scope: "col" },
  render: (args: TableThProps) => (
    <Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th {...args} data-testid="shown" />
          <Table.Th>Sown</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td>Basil</Table.Td>
          <Table.Td>3 March</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
} satisfies ComponentMeta<typeof Table.Th>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("shown").localName).toBe("th");
  },
};
