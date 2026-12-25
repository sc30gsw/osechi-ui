import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const avatarFixtures = {
  Avatar: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "AL" },
    drawings: [{ src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", alt: "Ada Lovelace" }],
  },
  AvatarGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof avatarFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
