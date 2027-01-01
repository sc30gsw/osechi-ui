type OpenCard = {
  readonly depth: number;
  readonly hears: (event: KeyboardEvent) => void;
};

const openCards = new Set<OpenCard>();

function tellTheInnermostFirst(event: KeyboardEvent): void {
  const latestFirst = [...openCards].reverse();
  for (const card of latestFirst.sort((one, other) => other.depth - one.depth)) {
    card.hears(event);
  }
}

export function hearKeysInnermostFirst(card: OpenCard): () => void {
  openCards.add(card);
  document.addEventListener("keydown", tellTheInnermostFirst);
  return () => {
    openCards.delete(card);
    if (openCards.size === 0) document.removeEventListener("keydown", tellTheInnermostFirst);
  };
}
