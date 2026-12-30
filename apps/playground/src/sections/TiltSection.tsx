import { Card, Stack, Text, Tilt, Title } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Glare", "Turns further", "Stays when left", "Follows from afar"] as const;

export function TiltSection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  return (
    <section id="tilt" aria-label="Tilt">
      <h2>Tilt</h2>
      <Stack>
        <Tilt
          ref={refOf("Tilt")}
          w="fit-content"
          maxRotate={has("Turns further") ? 30 : undefined}
          perspective={800}
          radius="2xl"
          transitionDuration={120}
          resetTransitionDuration={500}
          trackWindow={has("Follows from afar")}
          resetOnLeave={!has("Stays when left")}
          withGlare={has("Glare")}
        >
          <Card w={280} h={160} bg="blue.7" c="white">
            <Tilt.Layer ref={refOf("TiltLayer")} depth={0.8}>
              <Title order={3}>Sencha</Title>
            </Tilt.Layer>
            <Tilt.Layer depth={0.3} shift={12}>
              <Text>Picked in May</Text>
            </Tilt.Layer>
          </Card>
        </Tilt>
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(TiltSection, 521);
