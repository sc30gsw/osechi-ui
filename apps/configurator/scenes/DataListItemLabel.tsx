import { DataList, type DataListItemLabelProps } from "@osechi/core";

export function Demo(props: DataListItemLabelProps) {
  return (
    <DataList w="100%">
      <DataList.Item>
        <DataList.ItemLabel {...props} />
        <DataList.ItemValue>Paid</DataList.ItemValue>
      </DataList.Item>
    </DataList>
  );
}
