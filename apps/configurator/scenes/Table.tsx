import { Table, type TableProps } from "@osechi/core";
import { Show } from "solid-js";

export function Demo(props: TableProps) {
  return (
    <Table {...props}>
      <Show
        when={props.data}
        fallback={
          <>
            <Table.Caption>What grows in the garden</Table.Caption>
            <Table.Thead>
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
            <Table.Tfoot>
              <Table.Tr>
                <Table.Th>Together</Table.Th>
                <Table.Td />
                <Table.Td>15.1</Table.Td>
              </Table.Tr>
            </Table.Tfoot>
          </>
        }
      >
        {null}
      </Show>
    </Table>
  );
}
