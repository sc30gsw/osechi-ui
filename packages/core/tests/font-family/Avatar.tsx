import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Avatar } = library;

const reads = {
  Avatar: [
    ["root", theApps, byTestId("Avatar")],
    ["placeholder", theToken, (host) => byTestId("Avatar")(host)?.firstElementChild ?? null],
  ],
  AvatarGroup: [["root", theApps, byTestId("Avatar.Group")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const avatarFontFamily: FontFamilySection = {
  markup: () => (
    <Avatar.Group data-testid="Avatar.Group">
      <Avatar data-testid="Avatar" name="Ada Lovelace" />
    </Avatar.Group>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
