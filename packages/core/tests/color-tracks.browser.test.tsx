import type { JSX } from "@solidjs/web";
import { afterEach, expect, test } from "vite-plus/test";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { AlphaSlider, ColorPicker, HueSlider } = library;

const gate = openSolidDiagnosticsGate();
afterEach(() => expect(gate.rotateDescribed()).toEqual([]));

const tracks: readonly (readonly [name: string, draw: () => JSX.Element])[] = [
  ["HueSlider", () => <HueSlider value={120} aria-label="Hue" />],
  ["AlphaSlider", () => <AlphaSlider value={0.5} aria-label="Opacity" color="#ff0000" />],
  ["ColorPicker", () => <ColorPicker saturationLabel="Shade" hueLabel="Hue" />],
];

test.for(tracks)("the thin line in the track of %s grows with the theme's scale", ([, draw]) => {
  using page = shown(draw);
  page.host.style.setProperty("--osechi-scale", "2");

  const line = [...page.host.querySelectorAll('[class*="-sliderOverlay"]')].at(-1);
  expect(line && getComputedStyle(line).boxShadow).toBe("rgba(0, 0, 0, 0.1) 0px 0px 0px 2px inset");
});

test("the checkerboard in the track of AlphaSlider grows with the theme's scale", () => {
  using page = shown(() => <AlphaSlider value={0.5} aria-label="Opacity" color="#ff0000" />);
  page.host.style.setProperty("--osechi-scale", "2");

  const checkers = page.host.querySelector('[class*="-sliderOverlay"]');
  expect(checkers && getComputedStyle(checkers).backgroundSize).toBe("32px 32px");
});
