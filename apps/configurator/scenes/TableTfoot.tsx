import { Table, type TableTfootProps } from "@osechi/core";

export function Demo(props: TableTfootProps) {
  return (
    <Table>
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
      <Table.Tfoot {...props}>
        <Table.Tr>
          <Table.Th>Together</Table.Th>
          <Table.Td />
          <Table.Td>15.1</Table.Td>
        </Table.Tr>
      </Table.Tfoot>
    </Table>
  );
}
