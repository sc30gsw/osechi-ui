import { Table, type TableTrProps } from "@osechi/core";

export function Demo(props: TableTrProps) {
  return (
    <Table>
      <Table.Tbody>
        <Table.Tr {...props}>
          <Table.Td>Basil</Table.Td>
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
