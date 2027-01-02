import {
  createEffect,
  createRoot,
  createSignal,
  getOwner,
  onCleanup,
  runWithOwner,
} from "solid-js";

export function createArrivals<Item>(
  items: () => readonly Item[],
  read: (item: Item) => unknown,
): (item: Item) => boolean {
  const apart = runWithOwner(null, () => createRoot((dispose) => ({ owner: getOwner(), dispose })));
  onCleanup(apart.dispose);
  const [arrived, setArrived] = createSignal<ReadonlySet<Item>>(new Set());
  const watch = (item: Item) =>
    createRoot((dispose) => {
      const note = () => void setArrived((before) => new Set([...before, item]));
      createEffect(() => read(item), { effect: note, error: note });
      return dispose;
    });
  createEffect(items, (now) => {
    const stops = now.map((item) => runWithOwner(apart.owner, () => watch(item)));
    return () => {
      for (const stop of stops) stop();
    };
  });
  return (item) => arrived().has(item);
}
