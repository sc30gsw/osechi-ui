import { AngleSlider } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  angleSliderNames,
  angleSliderSectionId,
  compass,
  firstWind,
} from "#/src/sections/angle-slider-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  angleSliderNames.points,
  angleSliderNames.long,
  angleSliderNames.bare,
  angleSliderNames.readOnly,
  angleSliderNames.disabled,
] as const;

export function AngleSliderSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [told, setTold] = createSignal("");
  const [dragging, setDragging] = createSignal(false);
  return (
    <section id={angleSliderSectionId} aria-label="AngleSlider">
      <h2>AngleSlider</h2>
      <div style={{ padding: "2.5rem" }}>
        <AngleSlider
          ref={refOf("AngleSlider")}
          aria-label={angleSliderNames.wind}
          defaultValue={firstWind}
          size={140}
          thumbSize={has(angleSliderNames.long) ? 60 : undefined}
          marks={compass}
          restrictToMarks={has(angleSliderNames.points)}
          withLabel={!has(angleSliderNames.bare)}
          formatLabel={(degrees) => `${degrees}°`}
          readOnly={has(angleSliderNames.readOnly)}
          disabled={has(angleSliderNames.disabled)}
          onScrubStart={() => setDragging(true)}
          onScrubEnd={() => setDragging(false)}
          onChangeEnd={(degrees) => setTold(`${degrees}°`)}
        />
      </div>
      <output aria-label={angleSliderNames.told}>{dragging() ? "Dragging" : told()}</output>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(AngleSliderSection, 508);
