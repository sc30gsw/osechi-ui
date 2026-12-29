import { Group, RingProgress, Stack } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["More sencha", "Round caps", "Segments", "Starts at the bottom", "Thin"] as const;

export function RingProgressSection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  const sencha = () => (has("More sencha") ? 60 : 40);
  return (
    <section id="ring-progress" aria-label="RingProgress">
      <h2>RingProgress</h2>
      <Stack>
        <Group>
          <RingProgress
            ref={refOf("RingProgress")}
            aria-label="Tea in stock"
            label={`${sencha() + 25}%`}
            roundCaps={has("Round caps")}
            sectionGap={has("Round caps") ? 16 : undefined}
            sections={[
              {
                "aria-label": "Sencha",
                color: "green",
                tooltip: <span id="ring-progress-tooltip">Sencha, picked in May</span>,
                value: sencha(),
              },
              { "aria-label": "Hojicha", color: "orange", value: 25 },
            ]}
            segments={has("Segments") ? 20 : undefined}
            size={160}
            startAngle={has("Starts at the bottom") ? 90 : undefined}
            thickness={has("Thin") ? 6 : undefined}
            transitionDuration={300}
          />
          <RingProgress
            withAria={false}
            aria-hidden="true"
            rootColor="green.1"
            sections={[{ color: "green", value: sencha() }]}
            size={80}
            thickness={8}
          />
        </Group>
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(RingProgressSection, 520);
