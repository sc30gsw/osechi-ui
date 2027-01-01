import { ExpandingStatus } from "@osechi/animated";
import { Button, Group, Loader, Progress, Stack, Text } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Green",
  "White text",
  "Large",
  "Square",
  "Slow",
  "Keep on outside press",
  "Keep on Escape",
] as const;

type Toggle = (typeof toggles)[number];

const edges = ["static", "top", "bottom"] as const;

export function ExpandingStatusSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [muted, setMuted] = createSignal(false);
  const [asked, setAsked] = createSignal(0);
  const [uploadOpened, setUploadOpened] = createSignal(false);
  const [edge, setEdge] = createSignal(0);
  const look = () => ({
    color: has("Green") ? ("green.8" as const) : undefined,
    autoContrast: has("White text") ? false : undefined,
    size: has("Large") ? ("xl" as const) : undefined,
    radius: has("Square") ? 0 : undefined,
    transitionDuration: has("Slow") ? 1200 : undefined,
    closeOnClickOutside: !has("Keep on outside press"),
    closeOnEscape: !has("Keep on Escape"),
  });
  return (
    <section id="expanding-status" aria-label="ExpandingStatus">
      <h2>ExpandingStatus</h2>
      <div style={{ "min-height": "13rem", "text-align": "center" }}>
        <ExpandingStatus
          ref={refOf("ExpandingStatus")}
          defaultOpened={false}
          onOpenedChange={() => setAsked((count) => count + 1)}
          {...look()}
        >
          <ExpandingStatus.Target ref={refOf("ExpandingStatusTarget")}>
            Call 2:14
          </ExpandingStatus.Target>
          <ExpandingStatus.Details ref={refOf("ExpandingStatusDetails")}>
            <Stack gap="sm">
              <Text fw={600}>Front desk</Text>
              <Text size="sm">A question about the delivery of Monday</Text>
              <Group gap="xs" grow>
                <Button variant="default" onClick={() => setMuted((now) => !now)}>
                  {muted() ? "Unmute" : "Mute"}
                </Button>
                <Button color="red">Hang up</Button>
              </Group>
            </Stack>
          </ExpandingStatus.Details>
        </ExpandingStatus>
        <p>
          The call is {muted() ? "muted" : "heard"}, and the card was opened or closed {asked()}{" "}
          times.
        </p>
      </div>
      <div style={{ "min-height": "12rem", "text-align": "center" }}>
        <ExpandingStatus
          opened={uploadOpened()}
          onOpenedChange={(next) => setUploadOpened(next)}
          position={edges[edge()]}
        >
          <ExpandingStatus.Target>
            <Loader size="xs" aria-hidden="true" /> 3 of 8 photos
          </ExpandingStatus.Target>
          <ExpandingStatus.Details>
            <Stack gap="sm" w={260}>
              <Text fw={600}>Uploading to the garden album</Text>
              <Progress value={38} aria-label="Uploaded" />
              <Button variant="default" onClick={() => setUploadOpened(false)}>
                Make it small
              </Button>
            </Stack>
          </ExpandingStatus.Details>
        </ExpandingStatus>
      </div>
      <Button onClick={() => setEdge((now) => (now + 1) % edges.length)}>
        Move the upload: {edges[edge()]}
      </Button>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ExpandingStatusSection, 518);
