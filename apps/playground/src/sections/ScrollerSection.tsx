import { Button, Card, Group, Scroller, type ScrollerProps, Stack, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const teas = [
  "Sencha",
  "Gyokuro",
  "Matcha",
  "Hojicha",
  "Genmaicha",
  "Bancha",
  "Kukicha",
  "Tencha",
  "Mecha",
  "Konacha",
  "Shincha",
  "Wakoucha",
];

const harvests = Array.from({ length: 9 }, (_, index) => `Harvest of ${2018 + index}`);

const setups = {
  "Both controls": { showStartControl: true, showEndControl: true },
  "Wide controls": { controlSize: "xl" },
  "Without controls": { withControls: false },
  "Without dragging": { draggable: false },
} as const satisfies Record<string, ScrollerProps>;

export function ScrollerSection() {
  const { has, flip } = createToggles<keyof typeof setups>([]);
  const [chosen, setChosen] = createSignal("none");
  return (
    <section id="scroller" aria-label="Scroller">
      <h2>Scroller</h2>
      <Stack>
        <Card maw={420}>
          <Stack>
            <Scroller
              ref={refOf("Scroller")}
              edgeGradientColor="var(--osechi-color-surface)"
              {...propsOf(setups, has)}
            >
              <Group gap="xs" wrap="nowrap">
                <For each={teas}>
                  {(tea) => (
                    <Button variant="default" onClick={() => setChosen(tea)}>
                      {tea}
                    </Button>
                  )}
                </For>
              </Group>
            </Scroller>
            <Text>Chosen: {chosen()}</Text>
          </Stack>
        </Card>
        <Card maw={420}>
          <Scroller
            edgeGradientColor="var(--osechi-color-surface)"
            scrollAmount={120}
            startControlIcon="«"
            endControlIcon="»"
            startControlProps={{ "aria-label": "Earlier harvests" }}
            endControlProps={{ "aria-label": "Later harvests" }}
          >
            <Group gap="xs" wrap="nowrap">
              <For each={harvests}>{(harvest) => <Button variant="default">{harvest}</Button>}</For>
            </Group>
          </Scroller>
        </Card>
        <ToggleButtons names={namesOf(setups)} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(ScrollerSection, 523);
