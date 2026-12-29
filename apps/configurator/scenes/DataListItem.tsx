import { DataList, type DataListItemProps } from "@osechi/core";

export function Demo(props: DataListItemProps) {
  return (
    <DataList w="100%">
      <DataList.Item {...props}>
        <DataList.ItemLabel>Status</DataList.ItemLabel>
        <DataList.ItemValue>Paid</DataList.ItemValue>
      </DataList.Item>
    </DataList>
  );
}
