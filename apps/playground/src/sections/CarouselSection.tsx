import { Carousel } from "@osechi/carousel";
import type { JSX } from "@solidjs/web";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  carouselNames,
  carouselPlaces,
  carouselSectionId,
} from "#/src/sections/carousel-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const photo = {
  display: "grid",
  "place-items": "center",
  height: "96px",
  "background-color": "#0b5fae",
  color: "#fff",
} satisfies JSX.CSSProperties;

function Places() {
  return (
    <For each={carouselPlaces}>
      {(place) => (
        <Carousel.Slide>
          <div style={photo}>{place}</div>
        </Carousel.Slide>
      )}
    </For>
  );
}

export function CarouselSection() {
  const [shown, setShown] = createSignal(0);

  return (
    <section id={carouselSectionId} aria-label="Carousel">
      <h2>Carousel</h2>
      <Carousel
        ref={refOf("Carousel")}
        aria-label={carouselNames.photos}
        height={96}
        withIndicators
        onSlideChange={(index) => setShown(index)}
      >
        <Carousel.Slide ref={refOf("CarouselSlide")}>
          <div style={photo}>
            <a href="#photos-of-the-house" style={{ color: "inherit" }}>
              The whole house
            </a>
          </div>
        </Carousel.Slide>
        <Places />
      </Carousel>
      <p>
        Slides passed: <output>{shown()}</output>
      </p>
      <Carousel
        aria-label={carouselNames.round}
        height={96}
        slideSize="50%"
        slideGap="md"
        options={{ loop: true }}
      >
        <Places />
      </Carousel>
      <Carousel
        aria-label={carouselNames.rightToLeft}
        dir="rtl"
        height={96}
        slideSize={{ base: "100%", sm: "33.333333%" }}
        slideGap="sm"
        options={{ align: "start", slidesToScroll: 3 }}
        withIndicators
      >
        <Places />
      </Carousel>
      <Carousel
        aria-label={carouselNames.byThemselves}
        height={96}
        autoplay={{ delay: 1500 }}
        withIndicators
      >
        <Places />
      </Carousel>
    </section>
  );
}

placeOnPage(CarouselSection, 325);
