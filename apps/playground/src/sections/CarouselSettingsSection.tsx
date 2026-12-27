import { Carousel, type CarouselApi } from "@osechi/carousel";
import { Button, Group, Progress, Stack } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { createSignal, For } from "solid-js";
import {
  carouselSettingsId,
  carouselSettingsNames,
  tourPlaces,
} from "#/src/sections/carousel-settings-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const photo = {
  display: "grid",
  "place-items": "center",
  height: "100%",
  "min-height": "120px",
  "background-color": "#0f6b4f",
  color: "#fff",
} satisfies JSX.CSSProperties;

function Places() {
  return (
    <For each={tourPlaces}>
      {(place) => (
        <Carousel.Slide>
          <div style={photo}>{place}</div>
        </Carousel.Slide>
      )}
    </For>
  );
}

const settings = [
  "Arrows",
  "Arrow keys",
  "From top to bottom",
  "Sized by its own width",
  "Gap added to the slide size",
  "Moves by itself",
] as const;

type Setting = (typeof settings)[number];

export function CarouselSettingsSection() {
  const [api, setApi] = createSignal<CarouselApi>();
  const [progress, setProgress] = createSignal(0);
  const [asked, setAsked] = createSignal({ next: 0, previous: 0 });
  const { has, flip } = createToggles<Setting>(["Arrows", "Arrow keys"]);

  const follow = (given: CarouselApi) => {
    const read = () => setProgress(Math.round(given.scrollProgress() * 100));
    setApi(given);
    read();
    given.on("scroll", read);
  };

  return (
    <section id={carouselSettingsId} aria-label="Carousel settings">
      <h2>Carousel settings</h2>
      <Stack gap="sm">
        <Carousel
          aria-label={carouselSettingsNames.tour}
          height={120}
          initialSlide={2}
          controlSize={44}
          controlsOffset="lg"
          previousControlIcon={<span aria-hidden="true">←</span>}
          nextControlIcon={<span aria-hidden="true">→</span>}
          previousControlProps={{ "aria-label": "Earlier room" }}
          nextControlProps={{ "aria-label": "Later room" }}
          onPreviousSlide={() => setAsked((count) => ({ ...count, previous: count.previous + 1 }))}
          onNextSlide={() => setAsked((count) => ({ ...count, next: count.next + 1 }))}
          getApi={follow}
        >
          <Places />
        </Carousel>
        <Progress aria-label={carouselSettingsNames.progress} value={progress()} />
        <p data-testid="tour-requests">
          Asked for later rooms: {asked().next}, earlier rooms: {asked().previous}
        </p>
        <Group>
          <Button onClick={() => api()?.scrollTo(0)}>Back to the gate</Button>
        </Group>
        <Carousel
          aria-label={carouselSettingsNames.settings}
          w={320}
          height={has("From top to bottom") ? 240 : 120}
          slideSize={{ base: "100%", xs: "50%" }}
          slideGap="md"
          type={has("Sized by its own width") ? "container" : "media"}
          includeGapInSize={!has("Gap added to the slide size")}
          orientation={has("From top to bottom") ? "vertical" : "horizontal"}
          withControls={has("Arrows")}
          withKeyboardEvents={has("Arrow keys")}
          withIndicators
          getIndicatorProps={(index) => ({ "aria-label": `Show photo ${index + 1}` })}
          autoplay={has("Moves by itself")}
          getPlayControlProps={(isPlaying) => ({ "aria-label": isPlaying ? "Pause" : "Play" })}
        >
          <Places />
        </Carousel>
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(CarouselSettingsSection, 326);
