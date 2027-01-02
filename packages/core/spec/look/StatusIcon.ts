import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const icon = (props: Partial<PropsOf<"StatusIcon">> = {}) =>
  fixture("StatusIcon", { status: "waiting", label: "Upload", ...props });

const ring = { at: { part: "ring" } } as const;
const disc = { at: { part: "disc" } } as const;
const arc = { at: { part: "arc" } } as const;

export const statusIconLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const { accent, danger, muted } = visualReference[scheme];
    return [
      looks(icon(), "stroke", muted, undefined, { ...ring, scheme }),
      looks(icon({ status: "running" }), "stroke", accent, undefined, { ...arc, scheme }),
      looks(icon({ status: "failed" }), "fill", danger, undefined, { ...disc, scheme }),
      looks(icon({ status: "cancelled" }), "stroke", muted, undefined, { ...ring, scheme }),
    ];
  }),
  looks(icon(), "width", "1.5rem"),
  looks(icon(), "height", "1.5rem"),
  looks(icon({ size: "xs" }), "width", "0.75rem"),
  looks(icon({ size: "xl" }), "width", "2.5rem"),
  looks(icon(), "transition-property", "stroke-opacity, stroke", undefined, ring),
  looks(icon(), "transition-duration", "0.1s", undefined, ring),
  looks(icon(), "transition-property", "none", undefined, {
    ...ring,
    media: { reducedMotion: true },
  }),
  looks(icon({ status: "running" }), "animation-duration", "0.75s", undefined, arc),
  looks(icon({ status: "running" }), "animation-name", "none", undefined, {
    ...arc,
    media: { reducedMotion: true },
  }),
];
