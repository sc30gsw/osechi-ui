import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const qrCodeFixtures = {
  QRCode: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { logo: true },
    props: { logo: "Tea", value: "tea" },
    namesAPart: ["aria-label", "aria-labelledby"],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof qrCodeFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
