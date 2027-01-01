import { Box, Button, Card, Group, Stack, Timeline } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Times", "Every other side", "Right", "From the end", "Large bullets"] as const;

const steps = [
  { title: "Packed", time: "12:00", text: "Three boxes of tea" },
  { title: "On its way", time: "15:20", text: "With the bicycle courier" },
  { title: "Delivered", time: "17:30", text: "To the door" },
] as const;

export function TimelineSection() {
  const [active, setActive] = createSignal(0);
  const [isPaid, setPaid] = createSignal(false);
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  const bullet = (text: string) => (has("Large bullets") ? text : undefined);
  const timeOf = (time: string) => (has("Times") ? time : undefined);
  const isAcross = (place: number) => has("Every other side") && place % 2 === 1;
  return (
    <section id="timeline" aria-label="Timeline">
      <h2>Timeline</h2>
      <Stack>
        <Card>
          <Timeline
            ref={refOf("Timeline")}
            aria-label="Order"
            active={active()}
            align={has("Right") ? "right" : undefined}
            reverseActive={has("From the end")}
            bulletSize={has("Large bullets") ? 32 : undefined}
          >
            <Timeline.Item
              ref={refOf("TimelineItem")}
              title="Ordered"
              bullet={bullet("★")}
              opposite={timeOf("9:00")}
            >
              On the phone
            </Timeline.Item>
            <Show when={isPaid()}>
              <Box>
                <Timeline.Item
                  title="Paid"
                  bullet={bullet("★")}
                  opposite={timeOf("9:05")}
                  alternate={isAcross(1)}
                >
                  By card
                </Timeline.Item>
              </Box>
            </Show>
            <For each={steps}>
              {({ title, time, text }, index) => (
                <Timeline.Item
                  title={title}
                  bullet={bullet("★")}
                  opposite={timeOf(time)}
                  alternate={isAcross(index() + (isPaid() ? 2 : 1))}
                  lineVariant={index() === 1 ? "dashed" : undefined}
                >
                  {text}
                </Timeline.Item>
              )}
            </For>
          </Timeline>
        </Card>
        <Group>
          <Button onClick={() => setActive((now) => now + 1)}>Next step</Button>
          <Button onClick={() => setPaid(true)}>Pay the order</Button>
        </Group>
        <ToggleButtons names={settings} has={has} flip={flip} />
        <Card>
          <Timeline
            aria-label="Checks"
            active={0}
            color="yellow"
            autoContrast
            radius="sm"
            lineWidth={2}
            bulletSize={24}
          >
            <Timeline.Item index={0} title="Weighed" bullet="1" lineActive>
              Two kilograms
            </Timeline.Item>
            <Timeline.Item index={1} title="Address" bullet="2" active color="red" radius="xl">
              The street has no number
            </Timeline.Item>
          </Timeline>
        </Card>
      </Stack>
    </section>
  );
}

placeOnPage(TimelineSection, 515);
