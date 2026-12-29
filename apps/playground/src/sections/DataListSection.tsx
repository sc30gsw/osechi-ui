import { Badge, Card, DataList, Stack } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Labels above", "Lines", "Narrow labels", "Large", "More space"] as const;

export function DataListSection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  return (
    <section id="data-list" aria-label="DataList">
      <h2>DataList</h2>
      <Stack>
        <Card>
          <DataList
            ref={refOf("DataList")}
            orientation={has("Labels above") ? "vertical" : undefined}
            withDivider={has("Lines")}
            labelWidth={has("Narrow labels") ? 80 : undefined}
            size={has("Large") ? "lg" : undefined}
            gap={has("More space") ? "xl" : undefined}
          >
            <DataList.Item ref={refOf("DataListItem")}>
              <DataList.ItemLabel ref={refOf("DataListItemLabel")}>Status</DataList.ItemLabel>
              <DataList.ItemValue ref={refOf("DataListItemValue")}>
                <Badge color="green">Paid</Badge>
              </DataList.ItemValue>
            </DataList.Item>
            <DataList.Item>
              <DataList.ItemLabel>Order</DataList.ItemLabel>
              <DataList.ItemValue>Three boxes of tea</DataList.ItemValue>
            </DataList.Item>
            <DataList.Item>
              <DataList.ItemLabel>Address</DataList.ItemLabel>
              <DataList.ItemValue>
                12 Long Street, the house behind the bakery, second floor
              </DataList.ItemValue>
            </DataList.Item>
          </DataList>
        </Card>
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(DataListSection, 514);
