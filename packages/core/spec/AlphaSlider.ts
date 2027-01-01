import { expect } from "vite-plus/test";
import { colorSliderEntries, colorSliderReference } from "#/spec/color-slider-members.ts";
import { backgroundOf, computed, computedAs, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  ...colorSliderReference,
  props: [...colorSliderReference.props, "color"],
} as const satisfies Reference;

const { salmon, olive } = testColours;
const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const slider = (props: Props = {}) =>
  unbuilt("AlphaSlider", { value: 0.4, color: salmon, "aria-label": "Opacity", ...props });

const overlayPart = { part: "sliderOverlay" } as const;

export const alphaSliderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "AlphaSlider",
      reference,
      fixture: (props) => slider({ size: "lg", ...props }),
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("AlphaSlider", (props) => slider({ size: "lg", ...props })),
    ...colorSliderEntries({
      component: "AlphaSlider",
      fixtureOf: slider,
      max: 1,
      halfway: 0.5,
      aKeyOn: 0.55,
      aKeyBack: 0.45,
      aQuarter: 0.25,
    }),
    {
      id: "AlphaSlider.value.text",
      says: "assistive technology reads the value in percent, and the thumb shows the track through it",
      about: "prop value",
      fixture: slider({ value: 0.456 }),
      assert: ({ root, at }) => {
        expect(root.hasAttribute("data-alpha"), "data-alpha").toBe(true);
        expect(root.getAttribute("aria-valuetext")).toBe("46%");
        expect(backgroundOf(at({ part: "thumb" })), "the thumb").toBe("rgba(0, 0, 0, 0)");
      },
      status: "holds",
    },
    {
      id: "AlphaSlider.look.thin-thumb",
      says: "with look thin the thumb is filled with color at the opacity of value, over a checkerboard, and not with what is behind the slider",
      about: "prop look",
      fixture: slider({ look: "thin", value: 0.5, color: "rgb(255, 0, 0)" }),
      assert: ({ at, update }) => {
        const fill = () => computed(at({ part: "thumb" }), "background-image");
        const tintOf = (share: string) =>
          computedAs(
            "background-image",
            `linear-gradient(color-mix(in srgb, red ${share}, transparent), color-mix(in srgb, red ${share}, transparent))`,
          );
        expect(fill(), "the checkerboard").toContain("conic");
        expect(fill(), "50%").toContain(tintOf("50%"));
        update({ value: 1 });
        expect(fill(), "100%").toContain(tintOf("100%"));
        update({ color: "#fff)" });
        expect([fill(), backgroundOf(at({ part: "thumb" }))], "no colour").toEqual([
          "none",
          "rgb(255, 255, 255)",
        ]);
      },
      status: "holds",
    },
    {
      id: "AlphaSlider.color.track",
      says: "the track goes from clear to color, over a checkerboard",
      about: "prop color",
      fixture: slider({ style: { "--spec-colour": olive } }),
      assert: ({ all, update }) => {
        const [checkers, fade] = all(overlayPart);
        if (checkers === undefined || fade === undefined) throw new Error("It has no overlays.");
        const image = () => computed(fade, "background-image");
        expect(computed(checkers, "background-image"), "the checkerboard").toContain("conic");
        expect(image(), salmon).toContain(salmon);
        for (const color of ["#00ff00", "hsl(240, 100%, 50%)", "teal"]) {
          update({ color });
          expect(image(), color).toContain(computedAs("color", color));
        }
        update({ color: "var(--spec-colour)" });
        expect(image(), "a custom property").toContain(olive);
      },
      status: "holds",
    },
    {
      id: "AlphaSlider.color.invalid",
      says: "a color that no gradient can take, or a blank one, leaves the checkerboard",
      about: "prop color",
      fixture: slider(),
      assert: ({ all, update }) => {
        for (const color of ["nope", " ", "#fff)", "red; top: 0"]) {
          update({ color });
          const [, fade] = all(overlayPart);
          expect(fade && computed(fade, "background-image"), color).toBe("none");
        }
      },
      status: "holds",
    },
  ],
};
