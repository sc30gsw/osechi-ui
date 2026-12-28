import { Group, NumberFormatter, Stack, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const markets = {
  "United States": { prefix: "$", thousandSeparator: true },
  Germany: { suffix: " €", thousandSeparator: ".", decimalSeparator: "," },
  India: { prefix: "₹", thousandSeparator: true, thousandsGroupStyle: "lakh" },
  Japan: { suffix: " yen", thousandSeparator: true, thousandsGroupStyle: "wan" },
} as const;

type Market = keyof typeof markets;

const names = Object.keys(markets) as Market[];

const sales = [
  { name: "Three-tier box", total: 12345678.5 },
  { name: "Refunds", total: -4321.987 },
  { name: "Every year so far", total: "98765432109876543210.129" },
] as const;

const toggles = ["Two decimals at most", "Always all decimals", "Hide the minus sign"] as const;

export function NumberFormatterSection() {
  const [market, setMarket] = createSignal<Market>("United States");
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  return (
    <section id="number-formatter" aria-label="NumberFormatter">
      <h2>NumberFormatter</h2>
      <Stack>
        <For each={sales}>
          {({ name, total }, index) => (
            <Group justify="space-between" maw={420}>
              <Text>{name}</Text>
              <NumberFormatter
                ref={(element) => {
                  if (index() === 0) refOf("NumberFormatter")(element);
                }}
                data-sale={name}
                value={total}
                {...markets[market()]}
                decimalScale={has("Two decimals at most") ? 2 : undefined}
                fixedDecimalScale={has("Always all decimals")}
                allowNegative={!has("Hide the minus sign")}
              />
            </Group>
          )}
        </For>
      </Stack>
      <div>
        {names.map((name) => (
          <button
            type="button"
            aria-pressed={market() === name ? "true" : "false"}
            onClick={() => setMarket(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(NumberFormatterSection, 503);
