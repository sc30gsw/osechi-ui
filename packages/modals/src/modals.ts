import { sendModalsEvent } from "#/src/internal-events.ts";
import { modalIdOf } from "#/src/internal-id.ts";
import type {
  ContextModalUpdate,
  InnerPropsOf,
  ModalSettings,
  ModalUpdate,
  OpenConfirmModal,
  OpenContextModal,
  OsechiModal,
} from "#/src/types.ts";

/** Opens a modal over those that are open, in every mounted `ModalsProvider`, and gives its id. Call it in the browser. */
export function openModal(props: ModalSettings): string {
  const modalId = modalIdOf(props);
  sendModalsEvent("openModal", { ...props, modalId });
  return modalId;
}

/** Opens a modal that asks the user to confirm or cancel, and gives its id. */
export function openConfirmModal(props: OpenConfirmModal): string {
  const modalId = modalIdOf(props);
  sendModalsEvent("openConfirmModal", { ...props, modalId });
  return modalId;
}

/** Opens the modal that `ModalsProvider` registers under the name `modal`, and gives its id. */
export function openContextModal<Name extends OsechiModal>(
  props: OpenContextModal<InnerPropsOf<Name>> & { modal: Name },
): string {
  const modalId = modalIdOf(props);
  sendModalsEvent("openContextModal", { ...props, modalId });
  return modalId;
}

/** Closes the modal with this id. */
export function closeModal(id: string): void {
  sendModalsEvent("closeModal", id);
}

/** Calls the `onClose` of every open modal, from the top one down, then closes them all. */
export function closeAllModals(): void {
  sendModalsEvent("closeAllModals", undefined);
}

/** Changes the props of the open modal with this `modalId`. */
export function updateModal(update: ModalUpdate): void {
  sendModalsEvent("updateModal", update);
}

/** Changes the props of the open registered modal with this `modalId`, its `innerProps` one by one. */
export function updateContextModal(update: ContextModalUpdate): void {
  sendModalsEvent("updateContextModal", update);
}

/** The functions of this module under short names, for code outside components. */
export const modals = Object.freeze({
  open: openModal,
  close: closeModal,
  closeAll: closeAllModals,
  openConfirmModal,
  openContextModal,
  updateModal,
  updateContextModal,
});
