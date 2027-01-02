import { tourLook } from "#/spec/look/Tour.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { tourSpec } from "#/spec/Tour.ts";

export const tourRows = {
  Tour: {
    function: { written: tourSpec },
    look: { written: tourLook, completedBy: "step 13" },
  },
  TourBeacon: { coveredBy: "Tour" },
  TourBody: { coveredBy: "Tour" },
  TourCloseButton: { coveredBy: "Tour" },
  TourNavigation: { coveredBy: "Tour" },
  TourOverlay: { coveredBy: "Tour" },
  TourRoot: { coveredBy: "Tour" },
  TourStep: { coveredBy: "Tour" },
  TourTitle: { coveredBy: "Tour" },
  TourTooltip: { coveredBy: "Tour" },
} as const satisfies RegistryRows;

type Own = typeof tourRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
