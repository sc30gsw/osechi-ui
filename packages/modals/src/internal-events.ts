import type {
  ContextModalUpdate,
  ModalSettings,
  ModalUpdate,
  OpenConfirmModal,
  OpenContextModal,
} from "#/src/types.ts";

type ModalsEvents = {
  openModal: ModalSettings;
  openConfirmModal: OpenConfirmModal;
  openContextModal: OpenContextModal<object> & { modal: string };
  closeModal: string;
  closeAllModals: undefined;
  updateModal: ModalUpdate;
  updateContextModal: ContextModalUpdate;
};

type ModalsListeners = { [Name in keyof ModalsEvents]: (detail: ModalsEvents[Name]) => void };

const eventPrefix = "osechi-modals";

export function sendModalsEvent<Name extends keyof ModalsEvents>(
  name: Name,
  detail: ModalsEvents[Name],
): void {
  window.dispatchEvent(new CustomEvent(`${eventPrefix}:${name}`, { detail }));
}

export function listenForModalsEvents(listeners: ModalsListeners): () => void {
  const heard = Object.entries(listeners).map(([name, listener]) => ({
    type: `${eventPrefix}:${name}`,
    hear: (event: Event) => {
      Reflect.apply(listener, undefined, [Reflect.get(event, "detail")]);
    },
  }));
  for (const { type, hear } of heard) window.addEventListener(type, hear);
  return () => {
    for (const { type, hear } of heard) window.removeEventListener(type, hear);
  };
}
