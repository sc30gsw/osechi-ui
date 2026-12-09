import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const unstyledButton = () => fixture("UnstyledButton", {}, "Action");

export const unstyledButtonLook: LookSpec = [
  looks(unstyledButton(), "background-color", "transparent"),
  looks(unstyledButton(), "border-top-width", "0px"),
  looks(unstyledButton(), "padding-inline-start", "0px"),
  looks(unstyledButton(), "font-size", "1rem"),
  ...schemes.flatMap((scheme) => [
    looks(unstyledButton(), "outline-width", statuses.focusRingWidth, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(unstyledButton(), "outline-offset", statuses.focusRingOffset, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(unstyledButton(), "outline-color", visualReference[scheme].accent, undefined, {
      scheme,
      state: "focus-visible",
    }),
  ]),
];
