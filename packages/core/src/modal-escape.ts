export type OpenModal = {
  readonly takesEscape: () => boolean;
  readonly escaped: () => void;
};

const openModals = new Set<OpenModal>();

export function addOpenModal(modal: OpenModal): () => void {
  openModals.add(modal);
  return () => openModals.delete(modal);
}

const answered = new WeakSet<Event>();

export function answerEscape(event: Event): void {
  answered.add(event);
}

export function isEscapeAnswered(event: Event): boolean {
  return answered.has(event);
}

function keepsEscapeToItself(event: Event | undefined): boolean {
  const target = event?.target;
  return (
    target instanceof Element && target.getAttribute("data-osechi-stop-propagation") === "true"
  );
}

export function escapeOpenModals(event: Event | undefined): void {
  if (keepsEscapeToItself(event) || (event && isEscapeAnswered(event))) return;
  const taking = [...openModals].filter((modal) => modal.takesEscape());
  for (const modal of taking) modal.escaped();
}
