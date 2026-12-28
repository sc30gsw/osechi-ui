import { Table, type TableDataRendererProps } from "@osechi/core";

export function Demo(props: TableDataRendererProps) {
  return (
    <Table>
      <Table.DataRenderer {...props} />
    </Table>
  );
}
