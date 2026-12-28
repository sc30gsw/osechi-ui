import { Table, type TableTheadProps } from "@osechi/core";

export function Demo(props: TableTheadProps) {
  return (
    <Table>
      <Table.Thead {...props}>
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
  );
}
