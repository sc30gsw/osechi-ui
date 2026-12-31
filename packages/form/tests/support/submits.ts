export function submitEvent(): Event {
  return new Event("submit", { cancelable: true });
}

type Deferred = { promise: Promise<string | null>; resolve: (error: string | null) => void };

export function deferred(): Deferred {
  const { promise, resolve } = Promise.withResolvers<string | null>();
  return { promise, resolve };
}

export function nextTask(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 20);
  });
}

export function at<Item>(list: readonly Item[], index: number): Item {
  const found = list[index];
  if (found === undefined) throw new Error(`nothing at ${index}`);
  return found;
}
