import { Badge, OverflowList, type OverflowListProps } from "@osechi/core";

const teas = ["Sencha", "Matcha", "Hojicha", "Genmaicha", "Gyokuro", "Bancha", "Kukicha"];

export function Demo(props: Partial<OverflowListProps>) {
  return (
    <OverflowList
      data={teas}
      renderItem={(item) => <Badge>{String(item)}</Badge>}
      renderOverflow={(items) => <Badge>+{items.length} more</Badge>}
      w="100%"
      {...props}
    />
  );
}
