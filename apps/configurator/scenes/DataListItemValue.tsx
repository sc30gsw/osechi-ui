import { DataList, type DataListItemValueProps } from "@osechi/core";

export function Demo(props: DataListItemValueProps) {
  return (
    <DataList w="100%">
      <DataList.Item>
        <DataList.ItemLabel>Status</DataList.ItemLabel>
        <DataList.ItemValue {...props}>Paid</DataList.ItemValue>
      </DataList.Item>
    </DataList>
  );
}
