import { DataList, type DataListProps } from "@osechi/core";

export function Demo(props: DataListProps) {
  return (
    <DataList w="100%" {...props}>
      <DataList.Item>
        <DataList.ItemLabel>Status</DataList.ItemLabel>
        <DataList.ItemValue>Paid</DataList.ItemValue>
      </DataList.Item>
      <DataList.Item>
        <DataList.ItemLabel>Order</DataList.ItemLabel>
        <DataList.ItemValue>Three boxes of tea</DataList.ItemValue>
      </DataList.Item>
    </DataList>
  );
}
