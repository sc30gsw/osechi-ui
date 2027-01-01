import { ColorSchemeToggle } from "@osechi/animated";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  colorSchemeToggleId,
  colorSchemeToggleName,
  colorSchemeToggleToggles,
} from "#/src/sections/color-scheme-toggle-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function ColorSchemeToggleSection() {
  const { has, flip } = createToggles<(typeof colorSchemeToggleToggles)[number]>([]);
  return (
    <section id={colorSchemeToggleId} aria-label="ColorSchemeToggle">
      <h2>ColorSchemeToggle</h2>
      <ColorSchemeToggle
        ref={refOf("ColorSchemeToggle")}
        aria-label={colorSchemeToggleName}
        animated={!has("Change at once")}
        transitionDuration={has("Grow slowly") ? 2000 : undefined}
        lightIcon={has("Own icons") ? "☀" : undefined}
        darkIcon={has("Own icons") ? "☾" : undefined}
        variant={has("Grey surface") ? "default" : undefined}
        disabled={has("Turn the button off")}
      />
      <ToggleButtons names={colorSchemeToggleToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ColorSchemeToggleSection, 372);
