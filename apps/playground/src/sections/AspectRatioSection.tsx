import { AspectRatio, Box } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  aspectRatioImage,
  aspectRatioImageName,
  aspectRatioSectionId,
  aspectRatioToggles,
} from "#/src/sections/aspect-ratio-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function AspectRatioSection() {
  const { has, flip } = createToggles<(typeof aspectRatioToggles)[number]>([]);
  return (
    <Box component="section" id={aspectRatioSectionId} aria-label="Aspect ratio">
      <AspectRatio
        ref={refOf("AspectRatio")}
        w={320}
        mb="md"
        ratio={has("Ratio 16 / 9") ? 16 / 9 : undefined}
        unstyled={has("Unstyled")}
      >
        <img
          src={aspectRatioImage}
          alt={aspectRatioImageName}
          style={
            has("The image's own style")
              ? { width: "200px", "aspect-ratio": "2", "object-fit": "contain" }
              : undefined
          }
        />
      </AspectRatio>
      <ToggleButtons names={aspectRatioToggles} has={has} flip={flip} />
    </Box>
  );
}

placeOnPage(AspectRatioSection, 503);
