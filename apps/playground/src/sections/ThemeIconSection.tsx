import { Box, ThemeIcon } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  themeIconName,
  themeIconSectionId,
  themeIconToggles,
} from "#/src/sections/theme-icon-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function ThemeIconSection() {
  const { has, flip } = createToggles<(typeof themeIconToggles)[number]>([]);
  return (
    <Box component="section" id={themeIconSectionId} aria-label="Theme icon">
      <ThemeIcon
        ref={refOf("ThemeIcon")}
        role="img"
        aria-label={themeIconName}
        mb="md"
        variant={has("Light") ? "light" : undefined}
        color={has("Teal") ? "teal" : undefined}
        size={has("Large") ? "xl" : undefined}
        radius={has("Round") ? 22 : undefined}
        unstyled={has("Unstyled")}
      >
        ★
      </ThemeIcon>
      <ToggleButtons names={themeIconToggles} has={has} flip={flip} />
    </Box>
  );
}

placeOnPage(ThemeIconSection, 511);
