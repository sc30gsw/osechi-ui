import { fixture, looks } from "#/spec/fixtures.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const modal = (props: Partial<PropsOf<"Modal">> = {}) =>
  fixture("Modal", { label: "Dialog", opened: true, ...props }, "Body");

const insideACard = fixture("Card", {}, [
  fixture("Modal", { label: "Dialog", opened: true, withinPortal: false }, [fixture("Input")]),
]);

const content = { at: { part: "content" }, media: { width: "wide" } } as const;

export const modalLook: LookSpec = [
  looks(modal(), "width", "28rem", undefined, content),
  looks(modal({ size: "xs" }), "width", "20rem", undefined, content),
  looks(modal({ size: "sm" }), "width", "24rem", undefined, content),
  looks(modal({ size: "md" }), "width", "28rem", undefined, content),
  looks(modal({ size: "lg" }), "width", "32rem", undefined, content),
  looks(modal({ size: "xl" }), "width", "36rem", undefined, content),
  ...schemes.flatMap((scheme) => {
    const field = { at: { of: "Input", part: "input" }, scheme } as const;
    const { surface, surfaceShadow } = visualReference[scheme];
    return [
      looks(insideACard, "background-color", surface, undefined, field),
      looks(insideACard, "box-shadow", surfaceShadow, undefined, field),
    ];
  }),
];
