import { Badge, OverflowList } from "@osechi/core";

const teas = ["Sencha", "Matcha", "Hojicha", "Genmaicha", "Gyokuro", "Bancha", "Kukicha"];

export function Demo(props: Partial<Parameters<typeof OverflowList>[0]>) {
  return (
    <OverflowList
      data={teas}
      renderItem={(item) => <Badge>{String(item)}</Badge>}
      renderOverflow={(items) => <Badge>+{items.length} more</Badge>}
      {...props}
    />
  );
}
