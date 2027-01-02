import { Button, Card, EmptyState, type EmptyStateProps, Stack, Text } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const setups = {
  "Icon on the left": { align: "left" },
  "Grey background": { withIndicatorBackground: true },
  "Teal background": { variant: "light", color: "teal" },
  Large: { size: "xl" },
} as const satisfies Record<string, EmptyStateProps>;

export function EmptyStateSection() {
  const { has, flip } = createToggles<keyof typeof setups>([]);
  const [ordered, setOrdered] = createSignal(false);
  return (
    <section id="empty-state" aria-label="EmptyState">
      <h2>EmptyState</h2>
      <Stack>
        <Card>
          <Show when={!ordered()} fallback={<Text>Sencha, two boxes</Text>}>
            <EmptyState ref={refOf("EmptyState")} {...propsOf(setups, has)}>
              <EmptyState.Indicator ref={refOf("EmptyStateIndicator")}>
                <svg
                  width="1em"
                  height="1em"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9" />
                </svg>
              </EmptyState.Indicator>
              <EmptyState.Title ref={refOf("EmptyStateTitle")} order={3}>
                No orders yet
              </EmptyState.Title>
              <EmptyState.Description ref={refOf("EmptyStateDescription")}>
                Order a box of tea and it appears here with its delivery date.
              </EmptyState.Description>
              <EmptyState.Actions ref={refOf("EmptyStateActions")}>
                <Button onClick={() => setOrdered(true)}>Order sencha</Button>
              </EmptyState.Actions>
            </EmptyState>
          </Show>
        </Card>
        <Card>
          <EmptyState
            title="No tea left"
            description="The next harvest arrives in spring."
            icon="🍵"
            size="sm"
          >
            <EmptyState.Indicator>🫖</EmptyState.Indicator>
            <EmptyState.Indicator>☕</EmptyState.Indicator>
          </EmptyState>
        </Card>
        <ToggleButtons names={namesOf(setups)} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(EmptyStateSection, 522);
