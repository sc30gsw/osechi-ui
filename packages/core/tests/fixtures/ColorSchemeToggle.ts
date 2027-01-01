import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const colorSchemeToggleFixtures = {
  ColorSchemeToggle: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { lightIcon: true, darkIcon: true },
    namedBy: "aria-label",
    props: { "aria-label": "Dark mode", lightIcon: "L", darkIcon: "D", loading: true },
    drawings: [{ "aria-label": "Dark mode", loading: true }],
    carrier: "OsechiProvider",
    carrierProps: { withCssVariables: false },
    wraps: "IconButton",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof colorSchemeToggleFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
