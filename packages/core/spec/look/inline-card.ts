import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { mix, schemes, visualReference } from "#/spec/look/reference.ts";

export function inlineCardLooks(family: "Checkbox" | "Radio"): LookSpec {
  const indicator = fixture(`${family}Indicator`);
  const card = fixture(`${family}Card`, {}, "Bus");
  const chosen = fixture(`${family}Card`, { checked: true }, "Bus");
  const inACard = fixture(`${family}Card`, {}, [indicator]);
  return [
    ...schemes.flatMap((scheme) => {
      const tokens = visualReference[scheme];
      const under = mix(tokens.surface, 90, tokens.foreground, 2);
      const soft = mix(tokens.accent, tokens.soft, "transparent");
      return [
        looks(indicator, "background-color", tokens.surface, undefined, { scheme }),
        looks(indicator, "border-top-color", "transparent", undefined, { scheme }),
        looks(indicator, "box-shadow", tokens.surfaceShadow, undefined, { scheme }),
        looks(inACard, "background-color", tokens.neutral, undefined, {
          at: { of: `${family}.Indicator`, part: "root" },
          scheme,
        }),
        looks(card, "background-color", tokens.surface, undefined, { scheme }),
        looks(card, "box-shadow", tokens.surfaceShadow, undefined, { scheme }),
        looks(card, "background-color", under, undefined, { scheme, state: "hover" }),
        looks(chosen, "background-color", soft, undefined, { scheme }),
        looks(chosen, "border-top-color", tokens.accent, undefined, { scheme }),
      ];
    }),
    looks(card, "border-top-left-radius", "1.5rem"),
    looks(card, "transform", "scale(0.985)", undefined, { state: "pressed" }),
    looks(card, "transform", "none", undefined, {
      state: "pressed",
      media: { reducedMotion: true },
    }),
    looks(card, "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  ];
}
