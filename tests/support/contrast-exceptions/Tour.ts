import { mutedTextOf, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const tourContrast: PartContrast = {
  exceptions: [...mutedTextOf("TourBody"), ...mutedTextOf("TourNavigation", "stepCounter")],
};
