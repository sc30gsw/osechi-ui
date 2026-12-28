import { Box, Button, Indicator } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  indicatorButton,
  indicatorSectionId,
  indicatorToggles,
} from "#/src/sections/indicator-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function IndicatorSection() {
  const { has, flip } = createToggles<(typeof indicatorToggles)[number]>([]);
  return (
    <Box component="section" id={indicatorSectionId} aria-label="Indicator">
      <Indicator
        ref={refOf("Indicator")}
        inline
        m="md"
        color="red"
        label={has("Zero") ? 0 : has("Many") ? 120 : 3}
        maxValue={99}
        position={has("Bottom start") ? "bottom-start" : undefined}
        showZero={!has("Zero")}
        size={has("Square") ? 32 : undefined}
        radius={has("Square") ? "sm" : undefined}
        offset={has("Square") ? 8 : undefined}
        zIndex={has("Square") ? 5 : undefined}
        autoContrast={has("Square") ? false : undefined}
        withBorder={has("Border")}
        processing={has("Processing")}
        disabled={has("Disabled")}
        unstyled={has("Unstyled")}
      >
        <Button variant="default">{indicatorButton}</Button>
      </Indicator>
      <ToggleButtons names={indicatorToggles} has={has} flip={flip} />
    </Box>
  );
}

placeOnPage(IndicatorSection, 510);
