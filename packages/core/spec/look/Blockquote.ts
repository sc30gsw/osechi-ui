import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const quote = unbuilt("Blockquote", { icon: "i", cite: "Source" }, "Quote");
const at = { part: "cite" } as const;

export const blockquoteLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(quote, "color", visualReference[scheme].foreground, undefined, { scheme }),
    looks(quote, "color", visualReference[scheme].muted, undefined, { scheme, at }),
  ]),
  looks(quote, "border-left-width", "4px"),
  looks(quote, "border-top-width", "0px"),
  looks(quote, "padding-inline-start", "1rem"),
  looks(quote, "padding-top", "0.25rem"),
  looks(quote, "font-size", "1.125rem"),
  looks(quote, "line-height", "1.75rem"),
  looks(quote, "font-size", "0.875rem", undefined, { at }),
];
