import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion, progressReference, schemes, visualReference } from "#/spec/look/reference.ts";

const progress = (props: Partial<PropsOf<"Progress">> = {}) =>
  fixture("Progress", { value: 40, "aria-label": "Upload", ...props });

const section = { of: "Progress.Section", part: "root" } as const;

export const progressLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(progress(), "background-color", visualReference[scheme].neutral, undefined, { scheme }),
    looks(progress(), "background-color", visualReference[scheme].accent, undefined, {
      at: section,
      scheme,
    }),
  ]),
  ...Object.entries(progressReference.sizes).flatMap(([size, { height, radius }]) => [
    looks(progress({ size }), "height", height),
    looks(progress({ size }), "border-top-left-radius", radius),
    looks(progress({ size }), "border-end-end-radius", radius, undefined, { at: section }),
  ]),
  looks(progress(), "transition-property", "width", undefined, { at: section }),
  looks(progress(), "transition-duration", progressReference.duration, undefined, { at: section }),
  looks(progress(), "transition-timing-function", motion.out, undefined, { at: section }),
  looks(
    fixture("Progress.Root", {}, [
      fixture("Progress.Section", { value: 40, "aria-label": "Upload" }, [
        fixture("Progress.Label", {}, "Upload"),
      ]),
    ]),
    "font-weight",
    progressReference.labelWeight,
    undefined,
    { at: { of: "Progress.Label", part: "root" } },
  ),
  looks(progress({ indeterminate: true }), "animation-duration", "1.5s, 2.2s", undefined, {
    at: section,
  }),
  looks(
    progress({ indeterminate: true }),
    "animation-timing-function",
    "cubic-bezier(0.65, 0, 0.35, 1), linear",
    undefined,
    { at: section },
  ),
  looks(progress(), "transition-property", "none", undefined, {
    at: section,
    media: { reducedMotion: true },
  }),
];
