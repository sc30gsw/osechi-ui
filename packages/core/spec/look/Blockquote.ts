import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const quoteWith = (iconPosition: string) =>
  unbuilt("Blockquote", { icon: "i", iconPosition, cite: "Source" }, "Quote");
const quote = quoteWith("start");
const onTheLine = quoteWith("line");
const under = quoteWith("top");
const plain = unbuilt("Blockquote", {}, "Quote");
const at = { part: "cite" } as const;
const icon = { part: "icon" } as const;

export const blockquoteLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(quote, "color", visualReference[scheme].foreground, undefined, { scheme }),
    looks(quote, "color", visualReference[scheme].muted, undefined, { scheme, at }),
  ]),
  ...[plain, onTheLine, under].map((lined) => looks(lined, "border-left-width", "4px")),
  looks(quote, "border-left-width", "0px"),
  looks(quote, "border-top-width", "0px"),
  looks(quote, "padding-inline-start", "2.25rem"),
  looks(plain, "padding-inline-start", "1rem"),
  looks(onTheLine, "padding-inline-start", "1.25rem"),
  looks(under, "padding-inline-start", "1rem"),
  looks(quote, "padding-top", "0.25rem"),
  looks(quote, "font-size", "1.125rem"),
  looks(quote, "line-height", "1.75rem"),
  looks(quote, "font-size", "0.875rem", undefined, { at }),
  looks(onTheLine, "padding-top", "0.25rem", undefined, { at: icon }),
  looks(onTheLine, "border-top-left-radius", "50%", undefined, { at: icon }),
];
