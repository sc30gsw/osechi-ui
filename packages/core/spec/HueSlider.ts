import { expect } from "vite-plus/test";
import {
  colorSliderEntries,
  colorSliderReference as reference,
} from "#/spec/color-slider-members.ts";
import { backgroundOf, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const slider = (props: Props = {}) =>
  unbuilt("HueSlider", { value: 120, "aria-label": "Hue", ...props });

export const hueSliderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "HueSlider",
      reference,
      fixture: (props) => slider({ size: "lg", ...props }),
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("HueSlider", (props) => slider({ size: "lg", ...props })),
    ...colorSliderEntries({
      component: "HueSlider",
      fixtureOf: slider,
      max: 360,
      halfway: 180,
      aKeyOn: 198,
      aKeyBack: 162,
      aQuarter: 90,
    }),
    {
      id: "HueSlider.value.color",
      says: "the thumb is painted in the hue of value, and assistive technology reads it in degrees",
      about: "prop value",
      fixture: fixture("HueSlider", { value: 120, "aria-label": "Hue" }),
      assert: ({ root, at, update }) => {
        expect(root.hasAttribute("data-hue"), "data-hue").toBe(true);
        expect(backgroundOf(at({ part: "thumb" })), "120").toBe("rgb(0, 255, 0)");
        expect(root.getAttribute("aria-valuetext"), "120").toBe("120°");
        update({ value: 239.6 });
        expect(root.getAttribute("aria-valuetext"), "239.6").toBe("240°");
        update({ value: 240 });
        expect(backgroundOf(at({ part: "thumb" })), "240").toBe("rgb(0, 0, 255)");
      },
      status: "holds",
    },
    {
      id: "HueSlider.value.whole",
      says: "a drag and a key give a whole number of degrees",
      about: "prop onChange",
      fixture: slider({
        value: 1.4,
        onChange: (value: number) => {
          document.documentElement.dataset["heard"] = String(value);
        },
      }),
      assert: ({ root }) => {
        root.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
        );
        const { heard } = document.documentElement.dataset;
        delete document.documentElement.dataset["heard"];
        expect(heard).toBe("19");
      },
      status: "holds",
    },
  ],
};
