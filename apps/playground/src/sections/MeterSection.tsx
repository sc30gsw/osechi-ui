import { Button, Group, Meter, type MeterProps, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const settings = {
  "A thick track": { size: "xl" },
  "Square corners": { radius: 0 },
  Violet: { color: "violet" },
  "In gigabytes": { format: (value) => `${value / 5} of 20 GB` },
  "Only the track": { label: undefined, withValue: false, "aria-label": "Disk" },
} satisfies Readonly<Record<string, Partial<MeterProps>>>;

export function MeterSection() {
  const [used, setUsed] = createSignal(30);
  const { has, flip } = createToggles<keyof typeof settings>([]);
  return (
    <section id="meter" aria-label="Meter">
      <h2>Meter</h2>
      <Stack maw={420}>
        <Meter
          ref={refOf("Meter")}
          data-testid="meter-disk"
          label="Disk"
          withValue
          value={used()}
          low={50}
          high={80}
          optimum={0}
          {...propsOf(settings, has)}
        />
        <Meter
          data-testid="meter-battery"
          label="Battery"
          withValue
          value={100 - used()}
          low={20}
          high={50}
          optimum={100}
        />
        <Meter
          data-testid="meter-room"
          label="Room"
          withValue
          value={20 + used() / 5}
          min={20}
          max={40}
          format={(value) => `${value} °C`}
          transitionDuration={1000}
        />
        <Group>
          <Button onClick={() => setUsed(30)}>30% used</Button>
          <Button onClick={() => setUsed(65)}>65% used</Button>
          <Button onClick={() => setUsed(90)}>90% used</Button>
        </Group>
        <ToggleButtons names={namesOf(settings)} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(MeterSection, 533);
