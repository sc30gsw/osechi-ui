import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion, visualReference } from "#/spec/look/reference.ts";

const button = (props: Partial<PropsOf<"HoldConfirm">> = {}) =>
  fixture(
    "HoldConfirm",
    { hint: "Hold to delete", onConfirm: () => undefined, ...props },
    "Delete",
  );

const narrow = { media: { width: "narrow" } } as const;
const fill = { pseudo: "::before" } as const;
const heldOutline = button({ variant: "outline", color: "#c00000", "data-holding": "" } as Partial<
  PropsOf<"HoldConfirm">
>);
const overTheFill = `color-mix(in srgb, #c00000 70%, ${visualReference.light.foreground})`;
const message = { at: { part: "message" } } as const;

export const holdConfirmLook: LookSpec = [
  looks(button(), "height", "2.5rem", undefined, narrow),
  looks(button({ size: "md" }), "height", "2.75rem", undefined, narrow),
  looks(button(), "border-top-left-radius", "1.5rem"),
  looks(button(), "pointer-events", "auto"),
  looks(button({ status: "pending" }), "pointer-events", "none"),
  looks(button({ status: "done" }), "pointer-events", "none"),
  looks(button({ status: "failed" }), "pointer-events", "auto"),
  looks(button(), "pointer-events", "none", undefined, fill),
  looks(button(), "transition-property", "clip-path", undefined, fill),
  looks(button(), "transition-timing-function", motion.out, undefined, fill),
  looks(button(), "opacity", "1", undefined, message),
  looks(heldOutline, "color", overTheFill),
  looks(heldOutline, "color", overTheFill, undefined, { state: "hover" }),
  looks(heldOutline, "color", overTheFill, undefined, { state: "pressed" }),
];
