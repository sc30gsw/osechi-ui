import { type Accessor, untrack } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { activeElementOf } from "#/src/internal-active.ts";
import { createElementAttachment, createElementAttachmentWhen } from "#/src/internal-attachment.ts";
import { watchTreesAround } from "#/src/internal-dom-observer.ts";
import { isComposing } from "#/src/internal-hotkey.ts";
import { createLeaving } from "#/src/internal-leaving.ts";
import { disposeAll, handleEvent, watchEvents } from "#/src/internal-listener.ts";
import {
  arrowTarget,
  blurredField,
  caretLimit,
  changeBetween,
  changedText,
  clampedCaret,
  editedField,
  emptyField,
  erasedBackward,
  erasedForward,
  erasedToStart,
  insertedText,
  type MaskEdit,
  type MaskStep,
  type MaskView,
  redoneField,
  textBefore,
  type Selection,
  typedKey,
  undoneField,
  viewOfField,
} from "#/src/internal-mask-decisions.ts";
import { createMaskField, type MaskFieldState } from "#/src/internal-mask-field.ts";
import { viewOf } from "#/src/internal-node.ts";
import type { MaskOptions, RefSetter } from "#/src/types.ts";

export type MaskReturn = {
  ref: RefSetter<HTMLInputElement>;
  /** What the field shows, empty slots included while they show. */
  value: Accessor<string>;
  /** The characters in the slots, without the literals. */
  rawValue: Accessor<string>;
  /** Whether every slot that is not optional is filled. */
  isComplete: Accessor<boolean>;
  /**
   * Clears the value and the undo history, and calls `onChangeRaw` with two empty strings. The empty
   * slots show again on the next key or focus, or at once with `alwaysShowMask`.
   */
  reset: () => void;
};

const ariaInvalid = "aria-invalid";

function selectionOf(input: HTMLInputElement): Selection {
  return {
    start: input.selectionStart ?? input.value.length,
    end: input.selectionEnd ?? input.value.length,
  };
}

function hasFocus(input: HTMLInputElement): boolean {
  return activeElementOf(input) === input;
}

function putCaret(input: HTMLInputElement, caret: number): void {
  if (hasFocus(input)) input.setSelectionRange(caret, caret);
}

type Page = {
  /** The view whose text each field got last. */
  readonly written: WeakMap<HTMLInputElement, MaskView>;
  composing: boolean;
};

function show(page: Page, input: HTMLInputElement, view: MaskView): void {
  page.written.set(input, view);
  if (input.value === view.display) return;
  page.composing = false;
  input.value = view.display;
  putCaret(input, caretLimit(view));
}

function isEditable(input: HTMLInputElement): boolean {
  return !input.readOnly && !input.disabled;
}

function withCommand(event: KeyboardEvent): boolean {
  return event.metaKey || (event.ctrlKey && !event.altKey);
}

function isPlain(event: KeyboardEvent): boolean {
  return !event.metaKey && !event.ctrlKey && !event.altKey;
}

function isPlainArrow(event: KeyboardEvent): boolean {
  return isPlain(event) && !event.shiftKey && ["ArrowLeft", "ArrowRight"].includes(event.key);
}

function historyTurnOf(event: KeyboardEvent): typeof undoneField | undefined {
  const letter = withCommand(event) ? event.key.toLowerCase() : "";
  if (letter === "z") return event.shiftKey ? redoneField : undoneField;
  return letter === "y" && !event.shiftKey ? redoneField : undefined;
}

function watchField(
  input: HTMLInputElement,
  field: MaskFieldState,
  page: Page,
  isLeaving: () => boolean,
  report: (before: MaskView, now: MaskView) => void,
): () => void {
  const view = viewOf(input);
  const frame = { pending: 0 };
  const leaving: { settle?: () => void; detached: boolean } = { detached: false };
  const removals = { stop: () => {} };
  const take = (step: MaskStep | undefined) => {
    if (!step) return;
    const before = field.shown();
    field.change(() => ({ ...step.field, focused: hasFocus(input) }));
    show(page, input, field.shown());
    putCaret(input, step.caret);
    report(before, field.shown());
  };
  const edit = (next: MaskEdit, caretBefore = selectionOf(input).start) => {
    if (next) take(editedField(field.staged(), next, caretBefore, field.rules()));
  };
  const writtenView = () => page.written.get(input) ?? field.shown();
  const adoptText = () => {
    if ([writtenView(), field.shown()].some(({ display }) => input.value === display)) return;
    const raw = field.rawIn(input.value);
    field.change((staged) => ({ ...staged, raw }));
  };
  const clampSoon = (target: (caret: number) => number) => {
    if (isLeaving()) return;
    view?.cancelAnimationFrame(frame.pending);
    frame.pending = view?.requestAnimationFrame(() => clamp(target)) ?? 0;
  };
  const clamp = (target: (caret: number) => number) => {
    if (isLeaving()) return;
    const { start, end } = selectionOf(input);
    if (start === end && target(start) !== start) putCaret(input, target(start));
  };
  const intoValue = (caret: number) => clampedCaret(caret, field.shown());
  const beforeTheEnd = (caret: number) => Math.min(caret, caretLimit(field.shown()));
  const readChange = (inputType: string) => {
    if (isLeaving()) return;
    const current = writtenView();
    const now = field.shown();
    if (input.value === current.display) {
      show(page, input, now);
      return;
    }
    const { value } = input;
    const caret = selectionOf(input).start;
    const before = textBefore(current, value, caret, inputType);
    const { inserted, ...range } = changeBetween(before, value, caret);
    const text = field.incoming(inserted);
    const next = changedText(current, { ...range, inserted: text }, inputType, field.rules());
    edit(
      current.display === now.display ? next : { ...next, caret: undefined },
      current.raw ? range.end : caretLimit(current),
    );
  };
  const editOf = (event: KeyboardEvent, selection: Selection) => {
    const { key } = event;
    const view = field.shown();
    if (key === "Backspace") {
      return { edit: (withCommand(event) ? erasedToStart : erasedBackward)(view, selection) };
    }
    if (key === "Delete") return { edit: erasedForward(view, selection) };
    if (!isPlain(event) || key.length !== 1) return undefined;
    return { edit: typedKey(view, selection, field.incoming(key)) };
  };
  const stepOverLiterals = (event: KeyboardEvent, { start, end }: Selection) => {
    const target = arrowTarget(field.shown(), start, event.key === "ArrowRight");
    if (start !== end || target === undefined) return;
    event.preventDefault();
    putCaret(input, target);
  };
  const press = (event: KeyboardEvent) => {
    if (isLeaving() || typeof event.key !== "string" || isComposing(event)) return;
    const selection = selectionOf(input);
    if (isPlainArrow(event)) stepOverLiterals(event, selection);
    if (!isEditable(input)) return;
    const turn = historyTurnOf(event);
    const edited = turn ? undefined : editOf(event, selection);
    if (turn || edited) event.preventDefault();
    if (turn) take(turn(field.staged(), selection.start, field.rules()));
    edit(edited?.edit);
  };

  const watchRemovals = () => {
    removals.stop();
    removals.stop = watchTreesAround(input, () => {
      if (isLeaving() || hasFocus(input)) return;
      const { before, clears } = endFocus();
      leave(before, clears && input.isConnected);
    });
  };
  const endFocus = () => {
    removals.stop();
    page.composing = false;
    const before = field.shown();
    adoptText();
    return { before, clears: field.rules().autoClear && isEditable(input) };
  };
  const enter = () => {
    if (isLeaving()) return;
    leaving.settle?.();
    if (leaving.detached || isLeaving()) return;
    watchRemovals();
    field.change((staged) => ({ ...staged, focused: true, editedSinceFocus: false }));
    const { alwaysShowMask, showMaskOnFocus } = field.rules();
    if (alwaysShowMask || showMaskOnFocus) show(page, input, field.shown());
    clampSoon(intoValue);
  };
  const leftBy = (clears: boolean) =>
    blurredField(field.staged(), { ...field.rules(), autoClear: clears });
  const leave = (before: MaskView, clears: boolean) => {
    field.change(() => leftBy(clears));
    const now = field.shown();
    show(page, input, now);
    report(before, now.raw === "" ? { ...now, display: "" } : now);
  };
  const leaveUnlessBeingRemoved = (before: MaskView) => {
    show(page, input, viewOfField(leftBy(true), field.rules()));
    const settle = () => {
      if (leaving.settle !== settle) return;
      leaving.settle = undefined;
      if (!isLeaving()) leave(before, input.isConnected);
    };
    leaving.settle = settle;
    queueMicrotask(settle);
  };

  if (input.value !== "") adoptText();
  field.change((staged) => ({ ...staged, focused: hasFocus(input), editedSinceFocus: false }));
  show(page, input, field.shown());
  if (hasFocus(input)) {
    watchRemovals();
    clampSoon(intoValue);
  }

  return disposeAll([
    watchEvents<HTMLInputElement, "input">(input, ["input"], (event) => {
      const { inputType, isComposing: composing } = event as InputEvent;
      if (!composing) readChange(inputType ?? "");
    }),
    watchEvents(input, ["compositionstart"], () => {
      page.composing = true;
    }),
    watchEvents(input, ["compositionend"], () => {
      page.composing = false;
      readChange("insertCompositionText");
    }),
    watchEvents(input, ["focus"], enter),
    watchEvents<HTMLInputElement, "blur">(input, ["blur"], ({ relatedTarget }) => {
      if (isLeaving()) return;
      const { before, clears } = endFocus();
      if (clears && relatedTarget === null) leaveUnlessBeingRemoved(before);
      else leave(before, clears);
    }),
    watchEvents(input, ["mousedown"], () => clampSoon(beforeTheEnd)),
    watchEvents(input, ["mouseup"], () => clamp(intoValue)),
    handleEvent(input, "keydown", press),
    handleEvent(input, "paste", (event) => {
      if (isLeaving()) return;
      event.preventDefault();
      if (!isEditable(input)) return;
      const text = field.incoming(event.clipboardData?.getData("text") ?? "");
      if (text === "") return;
      edit(insertedText(field.shown(), selectionOf(input), text, field.rules()));
    }),
    () => {
      view?.cancelAnimationFrame(frame.pending);
      removals.stop();
      leaving.settle = undefined;
      leaving.detached = true;
      page.composing = false;
      field.change((staged) => ({ ...staged, focused: false }));
    },
  ]);
}

/**
 * Keeps a text field in a mask, such as a phone number, a date or a card number, while a user types,
 * deletes, pastes, drops and undoes, and returns the ref of the field, the text it shows and the raw
 * value without the mask.
 *
 * A key that the next slot does not take changes nothing. Literals come by themselves, and Backspace,
 * Delete and the arrow keys step over them. Ctrl or Cmd with Backspace erases from the caret to the
 * start. Ctrl or Cmd with Z undoes, and with Shift and Z, or Y, redoes, up to 100 changes back. A
 * click or a focus past the value puts the caret at its end. Text from an input method, such as a
 * Japanese one, is read when its composition ends, and so is what a phone's keyboard, a fill-in or a
 * drop writes. A field that is `readOnly` or `disabled` changes nothing, and `autoClear` leaves it as
 * it is. After a form's reset, call `reset`: the form changes the text and sends the field no event.
 *
 * Text the field holds when the ref receives it, as in markup from the server, is read as the value,
 * and calls nothing. The mask, its options and the callbacks are live. The primitive writes the
 * text into the field, so give the field no `value` of your own. A typed key sends no `input`
 * event: read `value`, `rawValue` or `onChangeRaw`.
 *
 * ```tsx
 * const phone = createMask({ mask: "(999) 999-9999", onComplete: (_shown, raw) => search(raw) });
 * return <input ref={phone.ref} type="tel" aria-label="Phone" />;
 * ```
 */
export function createMask(options: MaskOptions): MaskReturn {
  const field = createMaskField(options);
  const isLeaving = createLeaving();
  const page: Page = { written: new WeakMap(), composing: false };
  const attached: { input?: HTMLInputElement } = {};
  const watch = createElementAttachmentWhen<HTMLInputElement, true>(
    (input) => {
      attached.input = input;
      const stop = watchField(input, field, page, isLeaving, (before, now) => {
        if (now.raw === before.raw) return;
        untrack(() => options.onChangeRaw?.(now.raw, now.display));
        if (isLeaving() || !now.complete || before.completed) return;
        untrack(() => options.onComplete?.(now.display, now.raw));
      });
      return () => {
        attached.input = undefined;
        stop();
      };
    },
    () => {
      field.display();
      return true;
    },
  );
  const followText = createElementAttachment<HTMLInputElement, string>(
    (input) => {
      if (!page.composing) show(page, input, field.shown());
      return () => undefined;
    },
    () => field.display(),
  );
  const mark = createElementAttachmentWhen<HTMLInputElement, boolean>(
    (input, invalid) => {
      if (!invalid) input.removeAttribute(ariaInvalid);
      else input.setAttribute(ariaInvalid, "true");
      return () => {
        if (invalid) input.removeAttribute(ariaInvalid);
      };
    },
    () => access(options.invalid),
  );
  return {
    ref: (input) => {
      watch(input);
      followText(input);
      mark(input);
    },
    value: field.display,
    rawValue: field.raw,
    isComplete: field.complete,
    reset: () => {
      if (isLeaving()) return;
      field.rules();
      field.change(() => emptyField);
      if (attached.input) show(page, attached.input, field.shown());
      untrack(() => options.onChangeRaw?.("", ""));
    },
  };
}
