import { afterEach, expect, test } from "vite-plus/test";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { AlphaSlider, ColorPicker, HueSlider } = library;

const gate = openSolidDiagnosticsGate();
afterEach(() => expect(gate.rotateDescribed()).toEqual([]));

test("the thin line and the checkerboard of each colour track grow with the theme's scale", () => {
  using page = shown(() => (
    <>
      <HueSlider value={120} aria-label="Hue" />
      <AlphaSlider value={0.5} aria-label="Opacity" color="#ff0000" />
      <ColorPicker format="rgba" saturationLabel="Shade" hueLabel="Hue" alphaLabel="Opacity" />
    </>
  ));
  page.host.style.setProperty("--osechi-scale", "2");

  const overlays = [...page.host.querySelectorAll('[class*="-sliderOverlay"]')].map((overlay) =>
    getComputedStyle(overlay),
  );
  const lines = overlays.map(({ boxShadow }) => boxShadow).filter((line) => line !== "none");
  expect(lines).toEqual(Array(4).fill("rgba(0, 0, 0, 0.1) 0px 0px 0px 2px inset"));
  const tiles = overlays.map(({ backgroundSize }) => backgroundSize);
  expect(tiles.filter((size) => size !== "auto")).toEqual(Array(2).fill("32px 32px"));
});
