import { BackgroundImage, Text } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { clearSky, eveningSky } from "#/src/sections/background-image-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Evening photo", "Colour beneath", "Rounded"] as const;

type Toggle = (typeof toggles)[number];

export function BackgroundImageSection() {
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <section id="background-image" aria-label="BackgroundImage">
      <h2>BackgroundImage</h2>
      <BackgroundImage
        ref={refOf("BackgroundImage")}
        data-testid="background-image-live"
        src={has("Evening photo") ? eveningSky : clearSky}
        bg={has("Colour beneath") ? "#c5f6fa" : undefined}
        radius={has("Rounded") ? "xl" : undefined}
        w={320}
        h={200}
        p="md"
        mb="md"
      >
        <Text span px="xs" bg="var(--osechi-color-surface)">
          The tea house is open.
        </Text>
      </BackgroundImage>
      <BackgroundImage
        component="a"
        href="#background-image"
        data-testid="background-image-link"
        src={eveningSky}
        w={320}
        p="md"
        mb="md"
      >
        <Text span px="xs" bg="var(--osechi-color-surface)">
          Book a table
        </Text>
      </BackgroundImage>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(BackgroundImageSection, 69);
