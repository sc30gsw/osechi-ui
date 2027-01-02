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
    keptOff: {
      allowedInitialsColors: ["blue"],
      imageProps: { loading: "lazy" },
    },
    partsMissingFromServerMarkup: ["image"],
    paintsAColor: true,
  },
  AvatarGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { max: 1, total: 3, renderOverflow: () => "more" },
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof avatarFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
