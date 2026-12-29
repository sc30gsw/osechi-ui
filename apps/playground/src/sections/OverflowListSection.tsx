import { Badge, Button, Card, Group, OverflowList, Popover, Stack, Text } from "@osechi/core";
import { For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Narrow", "Two rows", "From the start", "Three at most"] as const;
const teas = ["Sencha", "Matcha", "Hojicha", "Genmaicha", "Gyokuro", "Bancha", "Kukicha"];

export function OverflowListSection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  return (
    <section id="overflow-list" aria-label="OverflowList">
      <h2>OverflowList</h2>
      <Stack>
        <Card w={has("Narrow") ? 260 : 440} maw="100%">
          <OverflowList
            ref={refOf("OverflowList")}
            data={teas}
            gap="xs"
            getItemKey={(tea) => tea}
            minVisibleItems={1}
            maxVisibleItems={has("Three at most") ? 3 : undefined}
            maxRows={has("Two rows") ? 2 : 1}
            collapseFrom={has("From the start") ? "start" : "end"}
            renderItem={(tea) => <Badge size="lg">{tea}</Badge>}
            renderOverflow={(hidden) => (
              <Popover>
                <Popover.Target>
                  <Button size="xs" variant="light">
                    +{hidden.length}
                  </Button>
                </Popover.Target>
                <Popover.Dropdown aria-label="More teas">
                  <Group id="overflow-list-more">
                    <For each={hidden}>{(tea) => <Text>{tea}</Text>}</For>
                  </Group>
                </Popover.Dropdown>
              </Popover>
            )}
          />
        </Card>
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(OverflowListSection, 517);
