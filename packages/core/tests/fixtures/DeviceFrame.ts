import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const deviceFrameFixtures = {
  DeviceFrame: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { device: "browser", address: "example.com", children: "Content" },
    partsMissingFromServerMarkup: ["camera"],
    drawnWith: { camera: { device: "phone" } },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof deviceFrameFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
