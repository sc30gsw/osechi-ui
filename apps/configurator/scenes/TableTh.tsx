import { Table, type TableThProps } from "@osechi/core";

export function Demo(props: TableThProps) {
  return (
    <Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th {...props}>Crop</Table.Th>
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
  );
}
