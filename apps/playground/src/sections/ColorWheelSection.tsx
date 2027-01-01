import { ColorSwatch, ColorWheel } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  colorWheelNames,
  colorWheelSectionId,
  firstPaint,
  trim,
} from "#/src/sections/color-wheel-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  colorWheelNames.soft,
  colorWheelNames.bare,
  colorWheelNames.thick,
  colorWheelNames.disabled,
] as const;

export function ColorWheelSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [hue, setHue] = createSignal<number>(firstPaint);
  const [told, setTold] = createSignal("");
  const [trimHue, setTrimHue] = createSignal<number>(trim.first);
  const [sent, setSent] = createSignal("");
  const [dragging, setDragging] = createSignal(false);
  const saturation = () => (has(colorWheelNames.soft) ? 60 : 100);
  const lightness = () => (has(colorWheelNames.soft) ? 75 : 50);
  return (
    <section id={colorWheelSectionId} aria-label="ColorWheel">
      <h2>ColorWheel</h2>
      <div style={{ display: "flex", gap: "2rem", "align-items": "center", padding: "1rem" }}>
        <ColorWheel
          ref={refOf("ColorWheel")}
          aria-label={colorWheelNames.paint}
          value={hue()}
          saturation={saturation()}
          lightness={lightness()}
          thickness={has(colorWheelNames.thick) ? 40 : undefined}
          withThumbIndicator={!has(colorWheelNames.bare)}
          disabled={has(colorWheelNames.disabled)}
          onChange={(degrees) => setHue(degrees)}
          onScrubStart={() => setDragging(true)}
          onScrubEnd={() => setDragging(false)}
          onChangeEnd={(degrees) => setTold(`${degrees}°`)}
        />
        <ColorSwatch
          color={`hsl(${hue()} ${saturation()}% ${lightness()}%)`}
          size={64}
          radius="md"
          role="img"
          aria-label="Paint"
        />
      </div>
      <output aria-label={colorWheelNames.told}>{dragging() ? "Dragging" : told()}</output>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get(trim.field);
          setSent(typeof value === "string" ? value : "");
        }}
      >
        <ColorWheel
          aria-label={colorWheelNames.trim}
          aria-valuetext={`${trimHue()} of 360`}
          name={trim.field}
          hiddenInputProps={{ id: "trim-input" }}
          size={96}
          thumbSize={12}
          step={trim.step}
          defaultValue={trim.first}
          onChange={(degrees) => setTrimHue(degrees)}
        />
        <button type="submit">Send the trim</button>
        <output aria-label={colorWheelNames.sent}>{sent()}</output>
      </form>
    </section>
  );
}

placeOnPage(ColorWheelSection, 508);
