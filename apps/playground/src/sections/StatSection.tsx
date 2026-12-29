import { Button, Card, Group, SimpleGrid, Stack, Stat } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Loading", "Large", "Less is better"] as const;

export function StatSection() {
  const [orders, setOrders] = createSignal(985);
  const [endsAt, setEndsAt] = createSignal<number>();
  const [ended, setEnded] = createSignal(0);
  const [ticks, setTicks] = createSignal(0);
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  const size = () => (has("Large") ? "xl" : undefined);
  return (
    <section id="stat" aria-label="Stat">
      <h2>Stat</h2>
      <Stack>
        <SimpleGrid minColWidth={240}>
          <Card>
            <Stat
              ref={refOf("Stat")}
              label="Orders"
              icon="★"
              value={orders()}
              diff={((orders() - 985) / 985) * 100}
              animate
              animationDuration={600}
              thousandSeparator
              loading={has("Loading")}
              positiveDirection={has("Less is better") ? "down" : undefined}
              size={size()}
            />
          </Card>
          <Card>
            <Stat size={size()}>
              <Stat.Label ref={refOf("StatLabel")}>Revenue</Stat.Label>
              <Stat.Diff
                ref={refOf("StatDiff")}
                value={-1.4}
                formatter={(change) => `${change} points`}
                labels={{ decrease: "since yesterday" }}
                positiveDirection="up"
                withIcon
              />
              <Stat.Value ref={refOf("StatValue")} prefix="$" suffix="USD">
                1,340.50
              </Stat.Value>
              <Stat.Icon ref={refOf("StatIcon")}>◆</Stat.Icon>
            </Stat>
          </Card>
          <Card>
            <Stat.Countdown
              ref={refOf("StatCountdown")}
              label="Sale ends in"
              value={endsAt()}
              format="mm:ss"
              size={size()}
              color="orange"
              icon="⏱"
              prefix="in"
              suffix="min"
              onTick={() => setTicks((times) => times + 1)}
              onFinish={() => setEnded((times) => times + 1)}
            />
          </Card>
          <Card>
            <Stat
              label="Water used"
              value={1234.5}
              color="blue"
              prefix="≈"
              suffix="l"
              decimalScale={2}
              fixedDecimalScale
              decimalSeparator=","
              thousandSeparator="."
              diff={-12}
              diffFormatter={(change) => `${change} l`}
              diffLabels={{ decrease: "less than last week" }}
              withDiffIcon={false}
              size={size()}
            />
          </Card>
          <Card>
            <Stat
              label="Kettle"
              value={96}
              formatter={(degrees) => `${degrees} °C`}
              size={size()}
            />
          </Card>
        </SimpleGrid>
        <Group>
          <Button onClick={() => setOrders((now) => now + 25)}>25 more orders</Button>
          <Button onClick={() => setOrders((now) => now - 50)}>50 orders fewer</Button>
          <Button onClick={() => setEndsAt(Date.now() + 3000)}>Start a sale of 3 seconds</Button>
        </Group>
        <ToggleButtons names={settings} has={has} flip={flip} />
        <output aria-label="Sales that ended">{ended()}</output>
        <output aria-label="Ticks of the sale">{ticks()}</output>
      </Stack>
    </section>
  );
}

placeOnPage(StatSection, 513);
