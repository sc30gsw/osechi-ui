import { type Accessor, createSignal, type Setter } from "solid-js";

/** @public */
export type HoveredHandlers = {
  /** Holds the index of the hovered item, or `null`. */
  readonly setHovered: Setter<number | null>;
  /** Goes back to `-1`, which is no item. */
  readonly resetHovered: () => void;
};

/**
 * The index of the item of a list that is hovered, `-1` at the start, and the handlers that change
 * it.
 *
 * ```tsx
 * const [hovered, { setHovered, resetHovered }] = createHovered();
 * <li onMouseEnter={() => setHovered(index())} onMouseLeave={resetHovered}>
 * ```
 * @public
 */
export function createHovered(): readonly [
  hovered: Accessor<number | null>,
  handlers: HoveredHandlers,
] {
  const [hovered, setHovered] = createSignal<number | null>(-1);
  return [
    hovered,
    {
      setHovered,
      resetHovered: () => {
        setHovered(-1);
      },
    },
  ];
}
