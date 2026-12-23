import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";

const loading = () => fixture("LoadingOverlay", { visible: true });

export const loadingOverlayLook: LookSpec = [
  looks(loading(), "background-color", "rgba(255, 255, 255, 0.75)", undefined, {
    at: { of: "Overlay", part: "root" },
    scheme: "light",
  }),
  looks(loading(), "width", "1.5rem", undefined, { at: { part: "loader" } }),
];
