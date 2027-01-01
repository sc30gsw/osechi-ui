import { ColorSchemeToggle } from "@osechi/animated";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  colorSchemeToggleName,
  colorSchemeToggleToggles,
} from "#/src/sections/color-scheme-toggle-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function ColorSchemeToggleSection() {
  const { has, flip } = createToggles<(typeof colorSchemeToggleToggles)[number]>([]);
  return (
    <section id="color-scheme-toggle" aria-label="ColorSchemeToggle">
      <h2>ColorSchemeToggle</h2>
      <ColorSchemeToggle
        ref={refOf("ColorSchemeToggle")}
        aria-label={colorSchemeToggleName}
        mb="md"
        animated={!has("Change at once")}
        transitionDuration={has("Grow slowly") ? 2000 : undefined}
        lightIcon={has("Own icons") ? "☀" : undefined}
        darkIcon={has("Own icons") ? "☾" : undefined}
        variant={
          has("From indigo to cyan") ? "gradient" : has("Plain surface") ? "default" : undefined
        }
        gradient={{ from: "indigo", to: "cyan", deg: 90 }}
        autoContrast={has("From indigo to cyan")}
        size={has("Large, square and red") ? "xl" : undefined}
        radius={has("Large, square and red") ? "sm" : undefined}
        color={has("Large, square and red") ? "red" : undefined}
        loading={has("Show a loader")}
        loaderProps={{ type: "dots" }}
        disabled={has("Turn the button off")}
      />
      <ToggleButtons names={colorSchemeToggleToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ColorSchemeToggleSection, 372);
