import { modalLook } from "#/spec/look/Modal.ts";
import { modalSpec } from "#/spec/Modal.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const modalRows = {
  Modal: {
    function: { written: modalSpec },
    look: { written: modalLook, completedBy: "step 13" },
  },
  ModalBody: { coveredBy: "Modal" },
  ModalCloseButton: { coveredBy: "Modal" },
  ModalContent: { coveredBy: "Modal" },
  ModalFooter: { coveredBy: "Modal" },
  ModalHeader: { coveredBy: "Modal" },
  ModalOverlay: { coveredBy: "Modal" },
  ModalRoot: { coveredBy: "Modal" },
  ModalStack: { coveredBy: "Modal" },
  ModalTitle: { coveredBy: "Modal" },
} as const satisfies RegistryRows;

type Own = typeof modalRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
