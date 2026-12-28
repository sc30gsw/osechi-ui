import { mutedTextOf, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const modalContrast: PartContrast = { exceptions: mutedTextOf("ModalBody") };
