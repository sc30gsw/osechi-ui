import { ColorInput, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  colorInputNames,
  colorInputPortals,
  colorInputSectionId,
  inkSwatches,
} from "#/src/sections/color-input-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  colorInputNames.rgba,
  colorInputNames.large,
  colorInputNames.pickedOnly,
  colorInputNames.readOnly,
  colorInputNames.plain,
  colorInputNames.held,
] as const;

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

export function ColorInputSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [ink, setInk] = createSignal("#1971c2");
  const [ended, setEnded] = createSignal("");
  return (
    <section id={colorInputSectionId} aria-label="ColorInput">
      <h2>ColorInput</h2>
      <Stack style={{ "max-width": "24rem", "padding-bottom": "20rem" }}>
        <ColorInput
          rootRef={refOf("ColorInput")}
          label={colorInputNames.ink}
          description="Type a colour or pick one"
          format={has(colorInputNames.rgba) ? "rgba" : "hex"}
          size={has(colorInputNames.large) ? "xl" : "sm"}
          disallowInput={has(colorInputNames.pickedOnly)}
          readOnly={has(colorInputNames.readOnly)}
          withPreview={!has(colorInputNames.plain)}
          withEyeDropper={!has(colorInputNames.plain)}
          eyeDropperButtonProps={{ "aria-label": colorInputNames.dropper }}
          swatches={inkSwatches}
          saturationLabel={colorInputNames.area}
          hueLabel={colorInputNames.hue}
          alphaLabel={colorInputNames.opacity}
          popoverProps={inThePortal(colorInputPortals.picker)}
          value={ink()}
          onChange={(color) => {
            if (!has(colorInputNames.held)) setInk(color);
          }}
          onChangeEnd={(color) => setEnded(color)}
        />
        <p>
          <output aria-label={colorInputNames.told}>{`${ink()} / ${ended()}`}</output>
        </p>
        <ToggleButtons names={toggles} has={has} flip={flip} />
        <ColorInput
          label={colorInputNames.border}
          defaultValue="#868e96"
          fixOnBlur={false}
          fullWidth
          eyeDropperIcon="+"
          saturationLabel={colorInputNames.borderArea}
          hueLabel={colorInputNames.borderHue}
          popoverProps={{ shadow: "xl" }}
        />
        <ColorInput
          label={colorInputNames.shadow}
          placeholder="No shadow"
          withPicker={false}
          closeOnColorSwatchClick
          swatches={inkSwatches}
          swatchesPerRow={3}
          popoverProps={inThePortal(colorInputPortals.swatches)}
        />
      </Stack>
    </section>
  );
}

placeOnPage(ColorInputSection, 508);
