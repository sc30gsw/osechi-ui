import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import {
  children,
  createEffect,
  createMemo,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";
import type { MentionsValue } from "#/src/create-mentions-value.ts";
import { selectionOf } from "#/src/create-mentions-value.ts";
import { FieldBox } from "#/src/field-box.ts";
import { giveRef } from "#/src/give-ref.ts";
import { InputBase, type InputBaseProps } from "#/src/InputBase.tsx";
import { inputFieldKeys, inputWrapperKeys } from "#/src/input-field-props.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import type { MentionProps } from "#/src/mention.ts";
import {
  changeIn,
  type MentionConfig,
  type MentionQuery,
  onceReplaced,
  readMentions,
} from "#/src/mention-text.ts";
import { oncePasted, withWholeMentions, writeMentions } from "#/src/mentions-clipboard.ts";
import type { MentionsProps } from "#/src/Mentions.tsx";
import { answerInTheList, answerToGhost, reasonOf } from "#/src/mention-answers.ts";
import { withPlainNewlines } from "#/src/mention-lines.ts";
import { MentionsTextLayer } from "#/src/mentions-text-layer.tsx";
import { answerEscape } from "#/src/modal-escape.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { handledKeys } from "#/src/part-props.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { given } from "#/src/renders-something.ts";
import { textId } from "#/src/text-id.ts";

const styles = stylex.create({
  control: {
    overflow: "hidden",
    position: "relative",
    width: "100%",
  },
});

type FieldPart =
  | "highlighter"
  | "highlight"
  | "inlineSuggestion"
  | "inlineSuggestionPrefix"
  | "inlineSuggestionText";

type AriaOfTheField = "aria-describedby" | "aria-invalid" | "aria-labelledby" | "aria-required";

export type FieldFallback = {
  readonly [Name in AriaOfTheField]: () => MentionsProps[Name];
};

type Control = HTMLInputElement | HTMLTextAreaElement;

type On<Of extends Event> = Of & { readonly currentTarget: Control };

type MentionsFieldProps = {
  readonly of: MentionsProps & { readonly singleLine: boolean };
  readonly root: object;
  readonly part: (name: FieldPart, given?: GivenToPart) => object;
  readonly fieldPart: (fallback: FieldFallback) => { readonly ref?: unknown };
  readonly content: MentionsValue;
  readonly store: ComboboxStore;
  readonly sources: readonly MentionProps[];
  readonly configs: readonly MentionConfig[];
  readonly query: MentionQuery | undefined;
  readonly ghost:
    | { readonly id: string; readonly before: string; readonly rest: string }
    | undefined;
  readonly canInteract: boolean;
  readonly setSuggests: (suggests: boolean) => void;
  readonly onSubmitted: (id: string) => void;
  readonly controlRef: (element: Control) => void;
};

const boxKeys: ReadonlySet<PropertyKey> = new Set([
  ...handledKeys,
  ...inputFieldKeys,
  ...inputWrapperKeys,
  "dir",
]);

const lateKeyOfAnInputMethod = 229;

const belongsToAnInputMethod = (event: KeyboardEvent) =>
  event.isComposing || Reflect.get(event, "keyCode") === lateKeyOfAnInputMethod;

export function MentionsField(props: MentionsFieldProps): JSX.Element {
  const { of, root, part, content, store } = untrack(() => ({ ...props }));
  const popover = usePopover("Mentions");
  const box = omit(root as Record<string, unknown>, (key) => !boxKeys.has(key));
  const error = children(() => of.error);
  const wrapperProps = merge(() => of.wrapperProps ?? {}, {
    get id() {
      return textId(of.wrapperProps?.id) ?? textId(of.id);
    },
  });
  let boxElement: HTMLElement | undefined;
  let anchor: HTMLElement | undefined;
  let layer: HTMLElement | undefined;
  let ghostLayer: HTMLElement | undefined;
  let control: Control | undefined;

  const anchorAt = createMemo((before: number | undefined) => props.query?.start ?? before ?? 0);
  createEffect(
    () => of.anchorMode === "left",
    (isLeft) => {
      const target = isLeft ? boxElement : anchor;
      if (target !== undefined) popover.floating.setTargetWithoutTrigger(target);
    },
  );

  const scrollTogether = () => {
    for (const each of [layer, ghostLayer]) {
      if (each === undefined || control === undefined) continue;
      each.scrollTop = control.scrollTop;
      each.scrollLeft = control.scrollLeft;
    }
  };
  createEffect(() => [content.text(), props.ghost], scrollTogether);

  const follow = (field: Control) => {
    if (content.select(selectionOf(field))) props.setSuggests(true);
  };
  onSettled(() => {
    const field = control;
    if (field === undefined) return undefined;
    const page = field.ownerDocument;
    const listening = new AbortController();
    page.addEventListener(
      "selectionchange",
      () => {
        if (field.matches(":focus")) untrack(() => follow(field));
      },
      { signal: listening.signal },
    );
    return () => listening.abort();
  });

  const singleLine = () => untrack(() => of.singleLine);
  const configs = () => untrack(() => props.configs);
  const canInteract = () => untrack(() => props.canInteract);

  const onInput = (event: On<InputEvent>) => {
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
    props.setSuggests(true);
  };

  const step = (event: KeyboardEvent): boolean => {
    const key = event.key.toLowerCase();
    if (!(event.metaKey || event.ctrlKey) || event.altKey || (key !== "z" && key !== "y")) {
      return false;
    }
    const way = key === "y" || event.shiftKey ? "redo" : "undo";
    const next = content.stepBack(way);
    if (next !== undefined) {
      event.preventDefault();
      content.change(next, { type: way });
      props.setSuggests(true);
    }
    return true;
  };

  const answer = (event: KeyboardEvent) => {
    const ghost = untrack(() => props.ghost);
    if (ghost !== undefined) {
      const isAtTheEnd = content.selectedNow().start === content.textNow().plain.length;
      const ghostAnswer = answerToGhost(event.key, event.shiftKey, isAtTheEnd);
      if (ghostAnswer === undefined) return;
      event.preventDefault();
      if (ghostAnswer === "submit") {
        props.onSubmitted(ghost.id);
        return;
      }
      answerEscape(event);
      props.setSuggests(false);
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
    if (!step(event)) answer(event);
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
    props.setSuggests(true);
  };

  const pressMention = (caret: number) => {
    if (control === undefined) return;
    control.focus();
    control.setSelectionRange(caret, caret);
    content.select({ start: caret, end: caret });
    props.setSuggests(true);
  };

  function TheControl(): JSX.Element {
    const claim = useInputWrapper()?.claim({
      id: () => textId(of.id),
      required: () => of.required === true,
      withAria: () => true,
      labelable: () => true,
    });
    const wrapperField = () => (claim?.held() ? claim : undefined);
    const isShown = () => store.dropdownOpened();
    const own = untrack(() => props.fieldPart)({
      "aria-describedby": () => wrapperField()?.describedBy(),
      "aria-invalid": () => (given(error()) ? "true" : undefined),
      "aria-labelledby": () => wrapperField()?.labelledBy(),
      "aria-required": () => (wrapperField()?.wiring().ariaRequired ? "true" : undefined),
    });
    const field = merge(own, {
      get id() {
        return wrapperField()?.id() ?? textId(of.id);
      },
      get "aria-autocomplete"() {
        return props.canInteract ? ("list" as const) : undefined;
      },
      get "aria-haspopup"() {
        return props.canInteract ? ("listbox" as const) : undefined;
      },
      get "aria-controls"() {
        return isShown() ? (store.listId() ?? undefined) : undefined;
      },
      get "aria-activedescendant"() {
        return isShown() ? (store.selectedOptionId() ?? undefined) : undefined;
      },
      get "data-osechi-stop-propagation"() {
        return isShown() || props.ghost !== undefined ? "true" : undefined;
      },
      get disabled() {
        return of.disabled;
      },
      get required() {
        return of.required;
      },
      get readonly() {
        return of.readOnly === true || of.mode === "static";
      },
      get spellcheck() {
        return of.spellcheck ?? false;
      },
      get value() {
        return content.text().plain;
      },
      ref: (element: Control) => {
        control = element;
        props.controlRef(element);
        giveRef(
          untrack(() => own["ref"]),
          element,
        );
      },
      onInput: (event: On<InputEvent>) => {
        callHandler(of.onInput, event);
        onInput(event);
      },
      onKeyDown,
      onCopy,
      onCut,
      onPaste,
      onCompositionStart: (event: On<CompositionEvent>) => {
        content.setComposing(true);
        callHandler(of.onCompositionStart, event);
      },
      onCompositionEnd: (event: On<CompositionEvent>) => {
        content.setComposing(false);
        callHandler(of.onCompositionEnd, event);
        setTimeout(content.settle);
      },
      onClick: (event: On<MouseEvent>) => {
        callHandler(of.onClick, event);
        content.select(selectionOf(event.currentTarget));
        props.setSuggests(true);
      },
      onBlur: (event: On<FocusEvent>) => {
        callHandler(of.onBlur, event);
        props.setSuggests(false);
      },
      onScroll: (event: On<Event>) => {
        callHandler(of.onScroll, event);
        scrollTogether();
      },
    });
    return (
      <Show
        when={of.singleLine}
        fallback={<textarea {...(field as JSX.TextareaHTMLAttributes<HTMLTextAreaElement>)} />}
      >
        <input
          {...(field as JSX.InputHTMLAttributes<HTMLInputElement>)}
          type="text"
          role="combobox"
          aria-expanded={isShown() ? "true" : "false"}
          data-single-line=""
        />
      </Show>
    );
  }

  return (
    <InputBase<typeof FieldBox>
      {...(box as InputBaseProps<typeof FieldBox>)}
      component={FieldBox}
      multiline
      size={of.size}
      variant={of.variant}
      error={error()}
      withAria={false}
      data-no-overflow=""
      ref={(element: HTMLElement) => {
        boxElement = element;
      }}
      wrapperProps={wrapperProps}
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        control?.focus();
      }}
    >
      <div class={of.unstyled ? undefined : compiledClass(styles.control)}>
        <MentionsTextLayer
          text={content.text()}
          singleLine={of.singleLine}
          minRows={of.minRows}
          maxRows={of.maxRows}
          selected={content.selected()}
          anchorAt={anchorAt()}
          sources={props.sources}
          renderMention={of.renderMention}
          onMentionPressed={props.canInteract ? pressMention : undefined}
          part={part}
          ref={(element) => {
            layer = element;
          }}
          anchorRef={(element) => {
            anchor = element;
          }}
        />
        <TheControl />
        <Show when={props.ghost}>
          {(ghost) => (
            <div
              {...part("inlineSuggestion", () => ({
                "data-single-line": of.singleLine ? "" : undefined,
              }))}
              aria-hidden="true"
              ref={(element) => {
                ghostLayer = element;
              }}
            >
              <span {...part("inlineSuggestionPrefix")}>{ghost().before}</span>
              <span {...part("inlineSuggestionText")}>{ghost().rest}</span>
            </div>
          )}
        </Show>
      </div>
    </InputBase>
  );
}
