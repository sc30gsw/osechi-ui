import { Button, Group, RollingNumber, Stack, Text } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = [
  "Always two decimals",
  "Euros",
  "Slow and even",
  "Own digit widths",
  "Read each change",
] as const;

export function RollingNumberSection() {
  const [balance, setBalance] = createSignal(985.5);
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  const add = (amount: number) => () => setBalance((now) => now + amount);
  return (
    <section id="rolling-number" aria-label="RollingNumber">
      <h2>RollingNumber</h2>
      <Stack>
        <Text>Balance</Text>
        <Text component="div" fz={40} fw={700}>
          <RollingNumber
            ref={refOf("RollingNumber")}
            value={balance()}
            prefix={has("Euros") ? undefined : "$ "}
            suffix={has("Euros") ? " €" : undefined}
            thousandSeparator={has("Euros") ? "." : true}
            decimalSeparator={has("Euros") ? "," : undefined}
            decimalScale={2}
            fixedDecimalScale={has("Always two decimals")}
            animationDuration={has("Slow and even") ? 2000 : undefined}
            timingFunction={has("Slow and even") ? "linear" : undefined}
            tabularNumbers={!has("Own digit widths")}
            withLiveRegion={has("Read each change")}
          />
        </Text>
        <Group>
          <Button onClick={add(25)}>Pay in 25</Button>
          <Button onClick={add(-25)}>Take out 25</Button>
          <Button onClick={add(-1500)}>Pay the rent</Button>
        </Group>
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(RollingNumberSection, 512);
