export type OpenModal = {
  readonly takesEscape: () => boolean;
  readonly escaped: () => void;
};

const openModals = new Set<OpenModal>();

export function addOpenModal(modal: OpenModal): () => void {
  openModals.add(modal);
  return () => openModals.delete(modal);
}

export function escapeOpenModals(): void {
  const taking = [...openModals].filter((modal) => modal.takesEscape());
  for (const modal of taking) modal.escaped();
}
