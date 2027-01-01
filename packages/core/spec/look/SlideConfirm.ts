import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion } from "#/spec/look/reference.ts";

const button = (props: Partial<PropsOf<"SlideConfirm">> = {}) =>
  fixture("SlideConfirm", {
    label: "Slide to pay",
    hint: "Press again to pay",
    onConfirm: () => undefined,
    ...props,
  });

const narrow = { media: { width: "narrow" } } as const;
const handle = { at: { part: "handle" } } as const;
const rail = { at: { part: "rail" } } as const;

export const slideConfirmLook: LookSpec = [
  looks(button(), "height", "2.75rem", undefined, narrow),
  looks(button({ size: "lg" }), "height", "3rem", undefined, narrow),
  looks(button(), "border-top-left-radius", "1.5rem"),
  looks(button(), "transform", "none"),
  looks(button(), "pointer-events", "auto"),
  looks(button({ status: "pending" }), "pointer-events", "none"),
  looks(button({ status: "done" }), "pointer-events", "none"),
  looks(button({ status: "failed" }), "pointer-events", "auto"),
  looks(button(), "cursor", "grab", undefined, handle),
  looks(button(), "pointer-events", "auto", undefined, handle),
  looks(button({ "data-disabled": false }), "pointer-events", "auto", undefined, handle),
  looks(button({ "data-disabled": true }), "pointer-events", "none", undefined, handle),
  ...[button({ disabled: true }), button({ status: "pending" }), button({ status: "done" })].map(
    (still) => looks(still, "pointer-events", "none", undefined, handle),
  ),
  looks(button(), "transition-property", "transform", undefined, rail),
  looks(button(), "transition-duration", "0.5s", undefined, rail),
  looks(button(), "transition-property", "none", undefined, {
    ...rail,
    media: { reducedMotion: true },
  }),
  ...(["pending", "done"] as const).flatMap((status) => [
    looks(button({ status }), "transition-timing-function", motion.out, undefined, rail),
    looks(button({ status }), "transition-duration", "0.25s", undefined, rail),
  ]),
];
