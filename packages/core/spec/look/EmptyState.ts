import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { mix, schemes, visualReference } from "#/spec/look/reference.ts";

const state = (props: PropsOf<"EmptyState"> = {}) =>
  fixture("EmptyState", { icon: "i", title: "No orders", description: "None yet", ...props });

export const emptyStateLook: LookSpec = schemes.flatMap((scheme) => {
  const tokens = visualReference[scheme];
  const atPart = (
    part: string,
    property: LookProperty,
    value: string,
    props?: PropsOf<"EmptyState">,
  ): LookEntry => looks(state(props), property, value, undefined, { at: { part }, scheme });
  return [
    atPart("title", "font-size", "1.125rem"),
    atPart("title", "color", tokens.foreground),
    atPart("description", "font-size", "0.875rem"),
    atPart("description", "color", tokens.muted),
    atPart("indicator", "font-size", "3rem"),
    atPart("indicator", "color", tokens.muted),
    atPart("indicator", "background-color", "transparent"),
    atPart("indicator", "background-color", tokens.neutral, { withIndicatorBackground: true }),
    atPart("indicator", "background-color", tokens.accent, { variant: "filled" }),
    atPart("indicator", "color", tokens.accentForeground, { variant: "filled" }),
    atPart("indicator", "background-color", mix(tokens.accent, tokens.soft, "transparent"), {
      variant: "light",
    }),
  ];
});
