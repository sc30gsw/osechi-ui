import { ColorPicker } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  brandSwatches,
  colorPickerNames,
  colorPickerSectionId,
  lineSwatches,
} from "#/src/sections/color-picker-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  colorPickerNames.opaque,
  colorPickerNames.large,
  colorPickerNames.onlySwatches,
  colorPickerNames.held,
  colorPickerNames.skipped,
] as const;

export function ColorPickerSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [brand, setBrand] = createSignal("rgba(255, 0, 0, 1)");
  const [ended, setEnded] = createSignal("");
  const [pressed, setPressed] = createSignal("");
  const [saved, setSaved] = createSignal("");
  return (
    <section id={colorPickerSectionId} aria-label="ColorPicker">
      <h2>ColorPicker</h2>
      <ColorPicker
        ref={refOf("ColorPicker")}
        format={has(colorPickerNames.opaque) ? "hex" : "rgba"}
        size={has(colorPickerNames.large) ? "xl" : "md"}
        withPicker={!has(colorPickerNames.onlySwatches)}
        focusable={!has(colorPickerNames.skipped)}
        swatches={brandSwatches}
        saturationLabel={colorPickerNames.area}
        hueLabel={colorPickerNames.hue}
        alphaLabel={colorPickerNames.opacity}
        value={brand()}
        onChange={(color) => {
          if (!has(colorPickerNames.held)) setBrand(color);
        }}
        onChangeEnd={(color) => setEnded(color)}
      />
      <p>
        <output aria-label={colorPickerNames.told}>{`${brand()} / ${ended()}`}</output>
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <form
        aria-label="Line"
        style={{ width: "24rem", "padding-block": "1rem" }}
        onSubmit={(event) => {
          event.preventDefault();
          const line = new FormData(event.currentTarget).get("line");
          setSaved(typeof line === "string" ? line : "");
        }}
      >
        <ColorPicker
          defaultValue="#1971c2"
          name="line"
          hiddenInputProps={{ id: "line-field" }}
          fullWidth
          radius={0}
          swatches={lineSwatches}
          swatchesPerRow={3}
          saturationLabel={colorPickerNames.line}
          hueLabel={colorPickerNames.lineHue}
          onColorSwatchClick={(color) => setPressed(color)}
        />
        <button type="submit">{colorPickerNames.save}</button>
        <output aria-label="Saved line">{`${saved()} / ${pressed()}`}</output>
      </form>
    </section>
  );
}

placeOnPage(ColorPickerSection, 508);
