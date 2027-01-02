type KeyListener = {
  readonly depth: number;
  readonly hears: (event: KeyboardEvent) => void;
};

const listeners = new Set<KeyListener>();

function tellTheInnermostFirst(event: KeyboardEvent): void {
  const latestFirst = [...listeners].reverse();
  for (const listener of latestFirst.sort((one, other) => other.depth - one.depth)) {
    listener.hears(event);
  }
}

export function hearKeysInnermostFirst(listener: KeyListener): () => void {
  listeners.add(listener);
  document.addEventListener("keydown", tellTheInnermostFirst);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) document.removeEventListener("keydown", tellTheInnermostFirst);
  };
}
