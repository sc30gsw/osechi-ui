import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookSpec, State } from "#/spec/format.ts";
import { breadcrumbsReference, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const texts = fixture("Breadcrumbs", {}, [fixture("Box", {}, "Home"), fixture("Box", {}, "Data")]);

const links = fixture("Breadcrumbs", {}, [
  fixture("Link", { href: "#home" }, "Home"),
  fixture("Text", { span: true }, "Data"),
]);

const breadcrumb = { at: { part: "breadcrumb" } } as const;
const separator = { at: { part: "separator" } } as const;
const link = { at: { of: "Link", part: "root" } } as const;

const pressable = (state: State, opacity: string): LookEntry =>
  looks(links, "opacity", opacity, undefined, { ...link, state });

export const breadcrumbsLook: LookSpec = [
  looks(texts, "font-size", breadcrumbsReference.fontSize),
  looks(texts, "font-weight", breadcrumbsReference.fontWeight),
  looks(texts, "height", breadcrumbsReference.lineHeight),
  looks(texts, "line-height", breadcrumbsReference.lineHeight, undefined, breadcrumb),
  looks(links, "font-size", breadcrumbsReference.fontSize, undefined, link),
  looks(links, "font-weight", breadcrumbsReference.fontWeight, undefined, link),
  looks(links, "line-height", breadcrumbsReference.lineHeight, undefined, link),
  pressable("rest", "1"),
  pressable("hover", "1"),
  pressable("pressed", statuses.hoveredOpacity),
  looks(links, "outline-width", statuses.focusRingWidth, undefined, {
    ...link,
    state: "focus-visible",
  }),
  ...schemes.flatMap((scheme) => [
    looks(texts, "color", visualReference[scheme].foreground, undefined, { scheme, ...breadcrumb }),
    looks(texts, "color", visualReference[scheme].muted, undefined, { scheme, ...separator }),
    looks(links, "color", visualReference[scheme].foreground, undefined, { scheme, ...link }),
  ]),
];
