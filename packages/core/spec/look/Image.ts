import { fixture, looks, radiusLengths } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";

const image = (props: Parameters<typeof fixture<"Image">>[1] = {}) =>
  fixture("Image", { alt: "A tea house", ...props });

export const imageLook: LookSpec = [
  looks(image(), "border-top-left-radius", "0px"),
  looks(image({ radius: "md" }), "border-top-left-radius", radiusLengths.md),
];
