import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const text = fixture("Typography", {}, "Text");

export const typographyLook: LookSpec = [
  looks(text, "font-size", "1rem"),
  looks(text, "line-height", "28px"),
  ...schemes.map((scheme) =>
    looks(text, "color", visualReference[scheme].foreground, undefined, { scheme }),
  ),
];
