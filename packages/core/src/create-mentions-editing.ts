import { untrack } from "solid-js";
import { belongsToAnInputMethod } from "#/src/belongs-to-an-input-method.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";
import { type MentionsValue, selectionOf } from "#/src/create-mentions-value.ts";
import { answerInTheList, answerToGhost, reasonOf } from "#/src/mention-answers.ts";
import { withPlainNewlines } from "#/src/mention-lines.ts";
import { changeIn, type MentionConfig, onceReplaced, readMentions } from "#/src/mention-text.ts";
import { oncePasted, withWholeMentions, writeMentions } from "#/src/mentions-clipboard.ts";
import type { MentionsProps } from "#/src/Mentions.tsx";
import { answerEscape } from "#/src/modal-escape.ts";

type On<Of extends Event> = Of & {
  readonly currentTarget: HTMLInputElement | HTMLTextAreaElement;
};

type MentionsEditingSetup = {
  readonly of: Pick<MentionsProps, "onInput" | "onKeyDown" | "onCopy" | "onCut" | "onPaste">;
  readonly singleLine: () => boolean;
  readonly configs: () => readonly MentionConfig[];
  readonly canInteract: () => boolean;
  readonly ghost: () => { readonly id: string } | undefined;
  readonly setSuggests: (suggests: boolean) => void;
  readonly onSubmitted: (id: string) => void;
};

export function createMentionsEditing(
  content: MentionsValue,
  store: ComboboxStore,
  setup: MentionsEditingSetup,
) {
  const { of, setSuggests } = setup;
  const singleLine = () => untrack(setup.singleLine);
  const configs = () => untrack(setup.configs);
  const canInteract = () => untrack(setup.canInteract);

  const onInput = (event: On<InputEvent>) => {
    callHandler(of.onInput, event);
    const field = event.currentTarget;
    const text = content.textNow();
    const typed = withPlainNewlines(field.value, singleLine());
    const { range, inserted } = changeIn(
      text.plain,
      typed,
      content.selectedNow(),
      field.selectionStart ?? typed.length,
    );
    const next = onceReplaced(text, range, inserted, configs());
    const removes = readMentions(next.value, configs()).spans.length < text.spans.length;
    content.change(next, { type: reasonOf(event.inputType, removes), nativeEvent: event });
    setSuggests(true);
  };

  const steps = (event: KeyboardEvent): boolean => {
    const key = event.key.toLowerCase();
    if (!(event.metaKey || event.ctrlKey) || event.altKey || (key !== "z" && key !== "y")) {
      return false;
    }
    if (content.step(key === "y" || event.shiftKey ? "redo" : "undo")) {
      event.preventDefault();
      setSuggests(true);
    }
    return true;
  };

  const answer = (event: KeyboardEvent) => {
    const ghost = untrack(setup.ghost);
    if (ghost !== undefined) {
      const isAtTheEnd = content.selectedNow().start === content.textNow().plain.length;
      const ghostAnswer = answerToGhost(event.key, event.shiftKey, isAtTheEnd);
      if (ghostAnswer === undefined) return;
      event.preventDefault();
      if (ghostAnswer === "submit") {
        setup.onSubmitted(ghost.id);
        return;
      }
      answerEscape(event);
      setSuggests(false);
      return;
    }
    if (!store.isDropdownOpened()) return;
    const selectedId = store.getSelectedOptionId();
    const listAnswer = answerInTheList(event.key, event.shiftKey, selectedId !== null);
    if (listAnswer === undefined) return;
    event.preventDefault();
    if (listAnswer === "next") store.selectNextOption();
    else if (listAnswer === "previous") store.selectPreviousOption();
    else if (listAnswer === "submit") store.clickSelectedOption();
    else {
      answerEscape(event);
      store.closeDropdown("keyboard");
    }
  };

  const onKeyDown = (event: On<KeyboardEvent>) => {
    callHandler(of.onKeyDown, event);
    content.select(selectionOf(event.currentTarget));
    if (event.defaultPrevented || !canInteract() || belongsToAnInputMethod(event)) return;
    if (!steps(event)) answer(event);
  };

  const onCopy = (event: On<ClipboardEvent>) => {
    callHandler(of.onCopy, event);
    const selected = selectionOf(event.currentTarget);
    if (event.defaultPrevented || selected.start === selected.end) return;
    event.preventDefault();
    writeMentions(event, content.textNow(), selected);
  };

  const onCut = (event: On<ClipboardEvent>) => {
    callHandler(of.onCut, event);
    const selected = selectionOf(event.currentTarget);
    if (event.defaultPrevented || !canInteract() || selected.start === selected.end) return;
    event.preventDefault();
    const text = content.textNow();
    const cut = withWholeMentions(text, selected);
    writeMentions(event, text, cut);
    content.change(onceReplaced(text, cut, "", configs()), { type: "cut", nativeEvent: event });
  };

  const onPaste = (event: On<ClipboardEvent>) => {
    callHandler(of.onPaste, event);
    if (event.defaultPrevented || !canInteract()) return;
    const field = event.currentTarget;
    const next = oncePasted(event.clipboardData, content.textNow(), selectionOf(field), configs(), {
      singleLine: singleLine(),
      maxLength: field.maxLength,
    });
    if (next === undefined) return;
    event.preventDefault();
    content.change(next, { type: "paste", nativeEvent: event });
    setSuggests(true);
  };

  return { onInput, onKeyDown, onCopy, onCut, onPaste };
}
