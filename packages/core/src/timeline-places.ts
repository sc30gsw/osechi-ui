import { createMutationObserver } from "@osechi/primitives";
import { createMemo, createSignal, onSettled } from "solid-js";

const inPageOrder = (one: Element, other: Element) =>
  one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

const sameItems = (one: readonly Element[], other: readonly Element[]) =>
  one.length === other.length && one.every((item, index) => item === other[index]);

export type JoinedItem = {
  readonly ref: (item: Element) => void;
  readonly place: () => number;
};

export function createTimelinePlaces() {
  const [items, setItems] = createSignal<readonly Element[]>([]);
  const placed = createMemo(() => items().toSorted(inPageOrder), { equals: sameItems });
  const listRef: (list: HTMLDivElement) => void = createMutationObserver(
    () => setItems((before) => [...before]),
    { childList: true, subtree: true },
  );
  let made = 0;
  return {
    listRef,
    count: () => placed().length || undefined,
    join: (): JoinedItem => {
      const order = made;
      made += 1;
      let item: Element | undefined;
      onSettled(() => {
        const joined = item;
        if (joined === undefined) return undefined;
        setItems((before) => [...before, joined]);
        return () => setItems((before) => before.filter((each) => each !== joined));
      });
      return {
        ref: (given) => (item = given),
        place: () => {
          const index = placed().findIndex((each) => each === item);
          return index === -1 ? order : index;
        },
      };
    },
  };
}
