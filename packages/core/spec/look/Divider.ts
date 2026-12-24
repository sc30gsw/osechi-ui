import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, separatorReference, visualReference } from "#/spec/look/reference.ts";

const label = { part: "label" } as const;

const labelled = () => fixture("Divider", { label: "Or" });

const vertical = () => fixture("Divider", { orientation: "vertical" });

export const dividerLook: LookSpec = [
  looks(fixture("Divider"), "border-top-width", separatorReference.thickness),
  looks(vertical(), "border-left-width", separatorReference.thickness),
  looks(labelled(), "font-size", "12px", undefined, { at: label }),
  looks(unbuilt("Divider", { size: "xl" }), "border-top-width", "5px"),
  ...schemes.flatMap((scheme) => [
    looks(fixture("Divider"), "border-top-color", separatorReference.color[scheme], undefined, {
      scheme,
    }),
    looks(vertical(), "border-left-color", separatorReference.color[scheme], undefined, {
      scheme,
    }),
    looks(labelled(), "color", visualReference[scheme].foreground, undefined, {
      at: label,
      scheme,
    }),
  ]),
];
