import { Box, Image } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { pageHasParameter } from "#/src/page-parameter.ts";
import { refOf } from "#/src/ref-of.ts";
import { broken, eveningPhoto, failedEarly, photo, spare } from "#/src/sections/image-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Broken address",
  "Evening photo",
  "No address",
  "Fallback",
  "Contain",
  "Rounded",
] as const;

type Toggle = (typeof toggles)[number];

export function ImageSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [errors, setErrors] = createSignal(0);
  const src = () => {
    if (has("No address")) return undefined;
    if (has("Broken address")) return broken;
    return has("Evening photo") ? eveningPhoto : photo;
  };
  return (
    <section id="image" aria-label="Image">
      <h2>Image</h2>
      <Box w={240} mb="md" bd="1px solid var(--osechi-color-border)">
        <Image
          ref={refOf("Image")}
          data-testid="image-live"
          alt="A tea house"
          src={src()}
          fallbackSrc={has("Fallback") ? spare : undefined}
          fit={has("Contain") ? "contain" : undefined}
          radius={has("Rounded") ? "xl" : undefined}
          h={180}
          onError={() => setErrors((count) => count + 1)}
        />
      </Box>
      <p>
        Failed loads: <output>{errors()}</output>
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <Show when={pageHasParameter(failedEarly)}>
        <p>This image had failed before the page was hydrated.</p>
        <Image
          data-testid={failedEarly}
          alt="A tea house"
          src={broken}
          fallbackSrc={spare}
          w={240}
          h={120}
        />
      </Show>
    </section>
  );
}

placeOnPage(ImageSection, 65);
