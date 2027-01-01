import type { JSX } from "@solidjs/web";
import { createMemo } from "solid-js";

export type FloatingBar = "grid" | "viewport";

type Slot =
  | { readonly holds: "toolbar" }
  | {
      readonly holds: "selectionBar";
      readonly floating: FloatingBar | undefined;
      readonly docks: boolean;
    };

type Piece = { readonly element: JSX.Element; readonly slot: Slot | undefined };

export type GridSlots = {
  readonly docks: boolean;
  readonly floating: FloatingBar | undefined;
  readonly hasSelectionBar: boolean;
  readonly selectionBar: JSX.Element;
  readonly toolbars: JSX.Element;
  readonly others: JSX.Element;
};

const slotOf = Symbol("slot");

type Tagged = { readonly [slotOf]?: () => Slot };

export function InSlot(props: {
  readonly slot: Slot;
  readonly children: JSX.Element;
}): JSX.Element {
  const element = props.children;
  const view: unknown = Object.assign(() => element, { [slotOf]: () => props.slot });
  return view as JSX.Element;
}

function piecesOf(given: unknown): Piece[] {
  if (Array.isArray(given)) return given.flatMap(piecesOf);
  if (typeof given !== "function") return [{ element: given as JSX.Element, slot: undefined }];
  const slot = (given as Tagged)[slotOf]?.();
  return slot === undefined ? piecesOf(given()) : [{ element: given(), slot }];
}

export function createSlots(children: () => JSX.Element): GridSlots {
  const given = createMemo(children);
  const pieces = createMemo(() => piecesOf(given()));
  const elementsIn = (holds: Slot["holds"] | undefined) =>
    createMemo(() =>
      pieces()
        .filter(({ slot }) => slot?.holds === holds)
        .map(({ element }) => element),
    );
  const bars = elementsIn("selectionBar");
  const toolbars = elementsIn("toolbar");
  const others = elementsIn(undefined);
  const bar = createMemo(() => {
    const first = pieces().find(({ slot }) => slot?.holds === "selectionBar")?.slot;
    return first?.holds === "selectionBar" ? first : undefined;
  });
  return {
    get docks() {
      return bar()?.docks === true;
    },
    get floating() {
      return bar()?.floating;
    },
    get hasSelectionBar() {
      return bars().length > 0;
    },
    get selectionBar() {
      return bars()[0];
    },
    get toolbars() {
      return toolbars();
    },
    get others() {
      return others();
    },
  };
}
