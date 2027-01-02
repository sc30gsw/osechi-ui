import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const pinInputFixtures = {
  PinInput: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { length: 1 },
    handlersHeardOffItsRef: ["onMouseEnter", "onMouseLeave", "onFocus", "onBlur"],
    drawnBy: { pinInput: "Input", input: "Input" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof pinInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
