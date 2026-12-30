import { type Accessor, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { createPinBoard, type PinBoard } from "#/src/create-pin-board.ts";
import { cellAfter, cellBefore } from "#/src/pin-focus-states.ts";
import { isFilled, pinCells, type PinStep } from "#/src/pin-input-states.ts";

/** @public */
export type PinInputOptions = {
  /** The number of cells. 4 without it. */
  length?: MaybeAccessor<number | undefined>;
  /** The code. While it is given, the app keeps the code and `onChange` asks it for each change. A space is an empty cell. */
  value?: MaybeAccessor<string | undefined>;
  /** The code at the start when no `value` is given. */
  defaultValue?: string;
  /** Called with the code at each change, by the user or by a command. A space stands for an empty cell before a filled one, and none is left at the end. */
  onChange?: (value: string) => void;
  /** Called with the code once every cell is filled, and again only after a cell was empty in between. */
  onComplete?: (value: string) => void;
};

/** @public */
export type PinInputController = {
  /** The number of cells. */
  readonly length: Accessor<number>;
  /** The code. A space stands for an empty cell before a filled one, and none is left at the end. */
  readonly value: Accessor<string>;
  /** The character of each cell, and an empty text for an empty one. */
  readonly fieldValues: Accessor<readonly string[]>;
  /** The place of the cell with the focus, from 0, and -1 when no cell has it. */
  readonly focusedIndex: Accessor<number>;
  readonly isComplete: Accessor<boolean>;
  /** Fills the cells from the first on. Characters past `length` are left out, and the `type` of the `PinInput` does not test them. */
  readonly setValue: (value: string) => void;
  /** Puts the first character of `value` in the cell at `index`, and empties it for an empty text. Does nothing for a place that has no cell. */
  readonly setFieldValue: (index: number, value: string) => void;
  /** Empties every cell, and leaves the focus where it is. */
  readonly clear: () => void;
  /** Gives the cell at `index` the focus. Does nothing for a place that has no cell. */
  readonly focus: (index: number) => void;
  /** Moves the focus to the cell after the one that has it or had it last, and to the first cell when none had it yet. Does nothing at the last cell. */
  readonly focusNext: () => void;
  /** Moves the focus to the cell before the one that has it or had it last, and to the last cell when none had it yet. Does nothing at the first cell. */
  readonly focusPrevious: () => void;
  /** The input of the cell at `index`, or `null` while no `PinInput` shows it. */
  readonly getInputNode: (index: number) => HTMLInputElement | null;
};

const boards = new WeakMap<PinInputController, PinBoard>();

export function boardOf(controller: PinInputController): PinBoard {
  const board = boards.get(controller);
  if (board === undefined) {
    throw new Error("Give PinInput the controller that createPinInput returned, not a copy of it.");
  }
  return board;
}

/**
 * Holds the code of a `PinInput` and moves its focus. Give what it returns to a `PinInput` as
 * `controller`, so that code outside it can fill, clear and focus the cells. The `PinInput` then
 * takes no `length`, `value`, `defaultValue`, `onChange` or `onComplete` of its own. One `PinInput`
 * at a time shows it. A command called after another one builds on it, and as with every signal the
 * accessors tell the result after the next flush.
 *
 * ```tsx
 * const code = createPinInput({ length: 6, onComplete: verify });
 * return (
 *   <>
 *     <PinInput controller={code} aria-label="Code" />
 *     <button onClick={() => { code.clear(); code.focus(0); }}>Start again</button>
 *   </>
 * );
 * ```
 * @public
 */
export function createPinInput(options: PinInputOptions = {}): PinInputController {
  const board = createPinBoard({
    get length() {
      return access(options.length) ?? 4;
    },
    get value() {
      return access(options.value);
    },
    get defaultValue() {
      return options.defaultValue;
    },
    onChange: (value) => options.onChange?.(value),
    onComplete: (value) => options.onComplete?.(value),
  });
  const ask = (step: () => PinStep) =>
    untrack(() => {
      board.readEarly();
      board.ask(step());
    });
  const setValue = (value: string) =>
    ask(() => ({ cells: pinCells(board.newest().length, value) }));
  const controller: PinInputController = {
    length: () => board.cells().length,
    value: board.code,
    fieldValues: board.cells,
    focusedIndex: board.focusedIndex,
    isComplete: () => isFilled(board.cells()),
    setValue,
    setFieldValue: (index, value) => {
      const [character = ""] = pinCells(1, value);
      ask(() => {
        const cells = board.newest();
        return cells[index] === undefined
          ? {}
          : { cells: cells.map((cell, at) => (at === index ? character : cell)) };
      });
    },
    clear: () => setValue(""),
    focus: (index) => ask(() => ({ focus: index })),
    focusNext: () => ask(() => ({ focus: cellAfter(board.focus()) })),
    focusPrevious: () => ask(() => ({ focus: cellBefore(board.focus(), board.inputs().length) })),
    getInputNode: (index) => board.inputs()[index] ?? null,
  };
  boards.set(controller, board);
  return controller;
}
