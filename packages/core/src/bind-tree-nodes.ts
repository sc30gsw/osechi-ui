import { untrack } from "solid-js";
import type { createTreeDrag } from "#/src/create-tree-drag.ts";
import type { createTreeMove } from "#/src/create-tree-move.ts";
import type { Behaviour, tree } from "#/src/headless.ts";
import type { RootGiven } from "#/src/part-props.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { pressTreeItem, pressTreeKey, type TreeItemEvent, type TreeRows } from "#/src/tree-item.ts";
import type { TreeNodeState, TreeParts } from "#/src/tree-node.tsx";

type BoundToNodes = {
  readonly behaviour: Behaviour<typeof tree>;
  readonly part: (name: "node" | "label" | "subtree", given?: GivenToPart) => RootGiven;
  readonly store: TreeParts["store"];
  readonly settings: TreeParts["settings"];
  readonly isMovable: () => boolean;
  readonly instructionsId: string;
  readonly rows: TreeRows["rows"];
  readonly elements: Map<string, HTMLElement>;
  readonly drag: ReturnType<typeof createTreeDrag>;
  readonly move: ReturnType<typeof createTreeMove>;
};

const isTypedText = ({ key, ctrlKey, metaKey, altKey }: KeyboardEvent) =>
  key.length === 1 && key !== " " && !ctrlKey && !metaKey && !altKey;

export function bindTreeNodes({
  behaviour,
  part,
  store,
  settings,
  isMovable,
  instructionsId,
  rows,
  elements,
  drag,
  move,
}: BoundToNodes): TreeParts {
  const bound = behaviour.bind(
    { root: {}, part },
    {
      node: ({ item }: TreeNodeState, element: (item: HTMLElement) => void) => ({
        slot: "item",
        props: () => ({ value: item().value }),
        ours: ["aria-busy", "aria-checked", "aria-describedby"],
        unheard: ["onClick"],
        hears: (event) =>
          !(event instanceof KeyboardEvent) ||
          (event.target === event.currentTarget && isTypedText(event)),
        own: {
          ref: element,
          onKeyDown: (event: TreeItemEvent<KeyboardEvent>) => {
            const pressed = untrack(item);
            if (untrack(isMovable) && move.press(event, pressed.value)) return;
            pressTreeKey(event, pressed, {
              rows,
              focus: (value) => elements.get(value)?.focus(),
            });
          },
          onFocusOut: ({ currentTarget, relatedTarget }: TreeItemEvent<FocusEvent>) => {
            if (relatedTarget instanceof Node && currentTarget.contains(relatedTarget)) return;
            move.cancelOn(untrack(item).value);
          },
        },
      }),
      label: ({ item, expanded }: TreeNodeState) => ({
        slot: "label",
        props: () => ({ value: item().value }),
        own: {
          onClick: (event: MouseEvent) => {
            const pressed = untrack(item);
            pressTreeItem(event, pressed, rows);
            elements.get(pressed.value)?.focus();
          },
          ...drag.handlersFor(() =>
            untrack(() => ({
              value: item().value,
              hasChildren: item().hasChildren,
              expanded: expanded(),
            })),
          ),
        },
      }),
      subtree: (value: () => string) => ({
        slot: "group",
        props: () => ({ value: value() }),
      }),
    },
  );

  const dragOver = (value: string) => {
    const { over } = drag.shown();
    if (over?.value === value) return over.position;
    const mark = move.shown()?.mark;
    return mark?.targetNode === value ? mark.position : undefined;
  };
  const isMoved = (value: string) => move.shown()?.value === value;
  return {
    store,
    settings,
    itemProps: (given, state, element) =>
      bound.part(
        "node",
        () => {
          const { value } = state.item();
          return {
            ...given(),
            "aria-describedby": isMovable() ? instructionsId : undefined,
            "data-value": value,
            "data-dragging": isMoved(value) || drag.shown().dragged === value ? "" : undefined,
          };
        },
        state,
        element,
      ),
    rowProps: (state) =>
      bound.part(
        "label",
        () => {
          const { value } = state.item();
          return {
            "data-value": value,
            ...(isMovable()
              ? {
                  role: "none",
                  draggable:
                    settings().withDragHandle !== true || drag.shown().handle === value
                      ? "true"
                      : "false",
                  "data-dragging": isMoved(value) || drag.lifted() === value ? "" : undefined,
                  "data-drag-over": dragOver(value),
                }
              : {}),
          };
        },
        state,
      ),
    groupProps: (value) => bound.part("subtree", () => ({}), value),
    showsGroup: (value) => behaviour.present("group", () => ({ value })),
    loaderProps: (level) => ({
      group: part("subtree"),
      item: part("node", () => ({ style: { "--tree-level": level } })),
      row: part("label"),
    }),
    handleFor: (value) =>
      isMovable() && settings().withDragHandle === true
        ? {
            onMouseDown: () => drag.grab(untrack(value)),
            tabindex: -1,
            "aria-hidden": "true",
          }
        : undefined,
    placed: (value, element) => {
      elements.set(value, element);
      return () => {
        if (elements.get(value) === element) elements.delete(value);
      };
    },
  };
}
