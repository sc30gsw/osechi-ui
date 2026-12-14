import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";

const overlay = (props: Parameters<typeof fixture<"Overlay">>[1] = {}) => fixture("Overlay", props);

export const overlayLook: LookSpec = [
  looks(overlay(), "background-color", "rgba(0, 0, 0, 0.6)"),
  looks(overlay({ backgroundOpacity: 0.3 }), "background-color", "rgba(0, 0, 0, 0.3)"),
  looks(overlay({ center: true }), "justify-content", "center"),
];
