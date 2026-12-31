import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, separatorReference, statuses, visualReference } from "#/spec/look/reference.ts";

const card = fixture("Card", { withBorder: true }, "Content");

const plain = fixture("Card", {}, "Content");

const raised = fixture("Card", { shadow: "md" }, "Content");

const section = { of: "CardSection", part: "root" } as const;

const lined = fixture("Card", {}, [
  fixture("CardSection", { withBorder: true }, "Photo"),
  fixture("Box", {}, "Content"),
]);

const linked = fixture("Card", {}, [
  unbuilt("CardSection", { component: "a", href: "#card" }, "Photo"),
]);

const onTheSection = { at: section, state: "focus-visible" } as const;

export const cardLook: LookSpec = [
  looks(card, "border-top-left-radius", "1.5rem"),
  looks(card, "border-top-width", "1px"),
  looks(card, "padding-top", "1rem"),
  looks(lined, "border-bottom-width", separatorReference.thickness, undefined, { at: section }),
  looks(card, "box-shadow", "none"),
  ...schemes.flatMap((scheme) => [
    looks(plain, "box-shadow", visualReference[scheme].surfaceShadow, undefined, { scheme }),
    looks(raised, "box-shadow", visualReference[scheme].overlayShadow, undefined, { scheme }),
    looks(card, "background-color", visualReference[scheme].surface, undefined, { scheme }),
    looks(card, "color", visualReference[scheme].foreground, undefined, { scheme }),
    looks(lined, "border-bottom-color", separatorReference.color[scheme], undefined, {
      at: section,
      scheme,
    }),
    looks(linked, "color", visualReference[scheme].foreground, undefined, { at: section, scheme }),
    looks(linked, "outline-width", statuses.focusRingWidth, undefined, { ...onTheSection, scheme }),
    looks(linked, "outline-color", visualReference[scheme].accent, undefined, {
      ...onTheSection,
      scheme,
    }),
  ]),
];
