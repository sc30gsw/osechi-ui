import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const cropper = (props: PropsOf<"ImageCropper"> = {}) => fixture("ImageCropper", props);

const at = { part: "viewport" };
const overlay = { part: "overlay" };

export const imageCropperLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(cropper(), "outline-color", visualReference[scheme].accent, undefined, {
      at,
      scheme,
      state: "focus-visible",
    }),
  ),
  looks(cropper(), "outline-width", statuses.focusRingWidth, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(cropper(), "outline-offset", statuses.focusRingOffset, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(cropper(), "border-top-left-radius", "1rem", undefined, { at }),
  looks(cropper(), "background-color", "black", undefined, { at }),
  looks(cropper(), "cursor", "grab", undefined, { at }),
  looks(cropper({ disabled: true }), "cursor", "default", undefined, { at }),
  looks(
    cropper(),
    "box-shadow",
    "inset 0 0 0 1px rgba(255, 255, 255, 0.8), 0 0 0 9999px rgba(0, 0, 0, 0.5)",
    undefined,
    { at: overlay },
  ),
  looks(cropper({ cropShape: "circle" }), "border-top-left-radius", "50%", undefined, {
    at: overlay,
  }),
  looks(cropper({ resizable: true }), "cursor", "move", undefined, { at: overlay }),
  looks(cropper({ resizable: true }), "cursor", "nwse-resize", undefined, {
    at: { part: "resizeHandle" },
  }),
];
