import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const loadingOverlayFixtures = {
  LoadingOverlay: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { visible: true },
    rendersWith: ["visible"],
    drawnBy: { loader: "Loader", overlay: "Overlay" },
    keptStyle: {
      "-webkit-backface-visibility": "hidden",
      "transition-duration": "150ms",
      "transition-property": "opacity",
      "transition-timing-function": "var(--osechi-ease-smooth)",
    },
    drawings: [{ visible: true }],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof loadingOverlayFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
