import { stableClass } from "#/packages/core/src/stable-class.ts";
import { type PartContrast } from "#/tests/support/contrast-parts.ts";

export const avatarContrast: PartContrast = {
  labels: [stableClass("Avatar", "placeholder")],
};
