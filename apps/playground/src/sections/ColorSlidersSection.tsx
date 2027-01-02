import { AlphaSlider, ColorSwatch, HueSlider } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  colorSliderNames,
  colorSlidersSectionId,
  firstInk,
} from "#/src/sections/color-sliders-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  colorSliderNames.thin,
  colorSliderNames.large,
  colorSliderNames.held,
  colorSliderNames.skipped,
] as const;

export function ColorSlidersSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [hue, setHue] = createSignal<number>(firstInk.hue);
  const [opacity, setOpacity] = createSignal<number>(firstInk.opacity);
  const [told, setTold] = createSignal("");
  const [dragging, setDragging] = createSignal(false);
  const ink = () => `hsl(${hue()}, 100%, 50%)`;
  const shared = () => ({
    look: has(colorSliderNames.thin) ? ("thin" as const) : ("thick" as const),
    size: has(colorSliderNames.large) ? "xl" : "md",
    focusable: !has(colorSliderNames.skipped),
    onScrubStart: () => setDragging(true),
    onScrubEnd: () => setDragging(false),
  });
  return (
    <section id={colorSlidersSectionId} aria-label="HueSlider and AlphaSlider">
      <h2>HueSlider and AlphaSlider</h2>
      <div style={{ display: "flex", gap: "1rem", "align-items": "center", padding: "1rem" }}>
        <ColorSwatch
          color={`hsl(${hue()} 100% 50% / ${opacity()})`}
          size={64}
          radius="md"
          role="img"
          aria-label="Ink"
        />
        <div style={{ width: "20rem" }}>
          <HueSlider
            {...shared()}
            ref={refOf("HueSlider")}
            aria-label={colorSliderNames.hue}
            value={hue()}
            onChange={(degrees) => {
              if (!has(colorSliderNames.held)) setHue(degrees);
            }}
            onChangeEnd={(degrees) => setTold(`Hue: ${degrees}°`)}
          />
          <AlphaSlider
            {...shared()}
            ref={refOf("AlphaSlider")}
            aria-label={colorSliderNames.opacity}
            color={ink()}
            value={opacity()}
            onChange={(share) => {
              if (!has(colorSliderNames.held)) setOpacity(share);
            }}
            onChangeEnd={(share) => setTold(`Opacity: ${share}`)}
          />
        </div>
      </div>
      <output aria-label={colorSliderNames.told}>{dragging() ? "Dragging" : told()}</output>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ColorSlidersSection, 507);
