import { Table, type TableTdProps } from "@osechi/core";

export function Demo(props: TableTdProps) {
  return (
    <Table>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td {...props}>Basil</Table.Td>
          <Table.Td>3 March</Table.Td>
        </Table.Tr>
        <Table.Tr>
          <Table.Td>Mint</Table.Td>
          <Table.Td>24 March</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  );
}
