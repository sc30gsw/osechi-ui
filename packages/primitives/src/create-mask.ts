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
  clampedCaret,
  editedField,
  editOfChange,
  emptyField,
  type MaskEdit,
  type MaskStep,
  type MaskView,
  redoneField,
  textBefore,
  type Selection,
  undoneField,
  viewOfField,
} from "#/src/internal-mask-decisions.ts";
import { rawTransformed } from "#/src/internal-mask.ts";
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
  /** Clears the value and the undo history, and calls `onChangeRaw` when there was a value. */
  reset: () => void;
  /**
   * Puts a raw value into the mask, as `formatMask` does, and clears the undo history. It calls
   * neither `onChangeRaw` nor `onComplete`. Call it from an event or `onSettled`, not while a
   * component is set up. Until the next edit, characters that find no slot are remembered but not in
   * `rawValue`, so a longer mask shows them.
   */
  setValue: (rawValue: string) => void;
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
  /** Ends a blur whose clearing waits to see whether the field is being removed. */
  settleBlur?: () => void;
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
  const attachment = { ended: false };
  const removals = { stop: () => {} };
  const take = (step: MaskStep | undefined) => {
    if (!step) return;
    const before = field.shown();
    field.change(() => ({ ...step.field, focused: hasFocus(input) }));
    show(page, input, field.shown());
    putCaret(input, step.caret);
    report(before, field.shown());
  };
  const edit = (next: MaskEdit, caretBefore = next.start, shown = field.shown()) => {
    const step = editedField(field.staged(), next, caretBefore, field.rules(), shown);
    take(step);
    return step !== undefined;
  };
  const writtenView = () => page.written.get(input) ?? field.shown();
  const adoptText = () => {
    if ([writtenView(), field.shown()].some(({ display }) => input.value === display)) return;
    const read = { start: 0, end: 0, asks: { insert: input.value } };
    const raw = editedField(emptyField, read, 0, field.rules())?.field.raw ?? "";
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
    const change = changeBetween(textBefore(current, value, caret, inputType), value, caret);
    if (change.start === change.end && change.inserted === "") {
      show(page, input, now);
      return;
    }
    const next = editOfChange(change, inputType);
    if (edit(next, current.raw ? change.end : caretLimit(current), current)) return;
    show(page, input, now);
    if (hasFocus(input)) input.setSelectionRange(next.start, next.end);
  };
  const editOf = (event: KeyboardEvent): MaskEdit["asks"] | undefined => {
    if (event.key === "Backspace") return withCommand(event) ? "toStart" : "backward";
    if (event.key === "Delete") return "forward";
    return isPlain(event) && event.key.length === 1 ? { insert: event.key } : undefined;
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
    const asks = turn ? undefined : editOf(event);
    if (turn || asks) event.preventDefault();
    if (turn) take(turn(field.staged(), selection.start, field.rules()));
    if (asks) edit({ ...selection, asks });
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
    page.settleBlur?.();
    if (attachment.ended || isLeaving()) return;
    watchRemovals();
    field.change((staged) => ({ ...staged, focused: true }));
    show(page, input, field.shown());
    clampSoon(intoValue);
  };
  const leftBy = (clears: boolean) =>
    blurredField(field.staged(), { ...field.rules(), autoClear: clears });
  const leave = (before: MaskView, clears: boolean) => {
    field.change(() => leftBy(clears));
    const now = field.shown();
    show(page, input, now);
    report(before, now);
  };
  const leaveUnlessBeingRemoved = (before: MaskView) => {
    show(page, input, viewOfField(leftBy(true), field.rules()));
    const settle = () => {
      if (page.settleBlur !== settle) return;
      page.settleBlur = undefined;
      if (!isLeaving()) leave(before, input.isConnected);
    };
    page.settleBlur = settle;
    queueMicrotask(settle);
  };

  if (input.value !== "") adoptText();
  field.change((staged) => ({ ...staged, focused: hasFocus(input) }));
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
      const insert = event.clipboardData?.getData("text") ?? "";
      edit({ ...selectionOf(input), asks: { insert } });
    }),
    () => {
      view?.cancelAnimationFrame(frame.pending);
      removals.stop();
      page.settleBlur = undefined;
      attachment.ended = true;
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
 * A key goes into the next slot that takes it, and the slots it passes over stay empty. One that no
 * slot from the caret on takes changes nothing. A character behind the caret stays unless the new one
 * needs its slot: then it moves to the next slot, and is dropped if that slot refuses it. Pasted text
 * may bring the literals of the mask or leave them out. Literals come by themselves, and Backspace,
 * Delete and the arrow keys step over them. Ctrl or Cmd with Backspace erases from the caret to the
 * start. Ctrl or Cmd with Z undoes, and with Shift and Z, or with Y, it redoes, up to 100 changes
 * back. A click or a focus past the value puts the caret at its end. Text from an input method, such
 * as a Japanese one, is read when its composition ends, and so is what a phone's keyboard, a fill-in
 * or a drop writes. A field that is `readOnly` or `disabled` changes nothing, and `autoClear` leaves
 * it as it is. After a form's reset, call `reset`: the form changes the text and sends the field no
 * event.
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
  const report = (before: MaskView, now: MaskView) => {
    if (now.raw !== before.raw) untrack(() => options.onChangeRaw?.(now.raw, now.display));
    if (isLeaving() || !now.complete || before.complete) return;
    untrack(() => options.onComplete?.(now.resting, now.raw));
  };
  const put = (raw: string) => {
    field.change(({ focused }) => ({ ...emptyField, focused, raw }));
    const now = field.shown();
    if (!attached.input) return;
    show(page, attached.input, now);
    putCaret(attached.input, caretLimit(now));
  };
  const watch = createElementAttachmentWhen<HTMLInputElement, true>(
    (input) => {
      attached.input = input;
      const stop = watchField(input, field, page, isLeaving, report);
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
      page.settleBlur?.();
      if (isLeaving()) return;
      const before = field.shown();
      put("");
      report(before, field.shown());
    },
    setValue: (rawValue) => {
      page.settleBlur?.();
      if (isLeaving()) return;
      put(rawTransformed(rawValue, field.rules()));
    },
  };
}
