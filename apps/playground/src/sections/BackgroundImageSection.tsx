import { BackgroundImage, Box, Text } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { clearSky, eveningSky, skyForBg } from "#/src/sections/background-image-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Evening photo", "Rounded"] as const;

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
      <Box data-testid="background-image-box" bg={skyForBg} w={320} h={120} p="md" mb="md">
        <Text span px="xs" bg="surface">
          A Box with the picture in bg.
        </Text>
      </Box>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(BackgroundImageSection, 69);
