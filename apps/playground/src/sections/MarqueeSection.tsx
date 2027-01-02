import { Badge, Button, Card, Marquee, Stack } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Paused", "Reversed", "Up and down", "Without fades"] as const;

export function MarqueeSection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  return (
    <section id="marquee" aria-label="Marquee">
      <h2>Marquee</h2>
      <Stack>
        <Card>
          <Marquee
            ref={refOf("Marquee")}
            duration={12_000}
            repeat={2}
            gap="lg"
            fadeEdgeColor="var(--osechi-color-surface)"
            fadeEdgeSize="15%"
            fadeEdges={!has("Without fades")}
            mah={has("Up and down") ? 120 : undefined}
            orientation={has("Up and down") ? "vertical" : "horizontal"}
            pauseOnHover
            playing={!has("Paused")}
            reverse={has("Reversed")}
          >
            <Badge size="lg">Sencha</Badge>
            <Badge size="lg">Matcha</Badge>
            <Button size="xs" variant="light">
              Order
            </Button>
          </Marquee>
        </Card>
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(MarqueeSection, 518);
