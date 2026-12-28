import { mutedTextOf, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const drawerContrast: PartContrast = { exceptions: mutedTextOf("DrawerBody") };
