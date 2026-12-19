import { Box, Button } from "@osechi/core";
import { themedByTheProvider, themeNames, themeSection } from "#/src/sections/theme-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function ThemeSection() {
  return (
    <section aria-label={themeSection}>
      <Box p="md">{themeNames.untouched}</Box>
      <div {...{ [themedByTheProvider]: "" }}>
        <Box p="md">{themeNames.themed}</Box>
        <Button>{themeNames.themedButton}</Button>
      </div>
    </section>
  );
}

placeOnPage(ThemeSection, 330);
