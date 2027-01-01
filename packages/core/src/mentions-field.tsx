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
import { createMentionsEditing } from "#/src/create-mentions-editing.ts";
import {
  type MentionsControl,
  type MentionsValue,
  type On,
  selectionOf,
} from "#/src/create-mentions-value.ts";
import { FieldBox } from "#/src/field-box.ts";
import { ownFieldRef } from "#/src/focus-once-added.ts";
import { giveRef } from "#/src/give-ref.ts";
import { InputBase, type InputBaseProps } from "#/src/InputBase.tsx";
import { inputFieldKeys, inputWrapperKeys } from "#/src/input-field-props.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import type { MentionProps } from "#/src/mention.tsx";
import type { MentionConfig, MentionQuery } from "#/src/mention-text.ts";
import type { MentionsProps } from "#/src/Mentions.tsx";
import { MentionsTextLayer } from "#/src/mentions-text-layer.tsx";
import { ariaKey, ariaName, ariaValue, isWritten } from "#/src/part-attributes.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { handledKeys } from "#/src/part-props.ts";
import { type GivenToPart, givenUnder } from "#/src/parts.ts";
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
  | "field"
  | "highlighter"
  | "highlight"
  | "inlineSuggestion"
  | "inlineSuggestionPrefix"
  | "inlineSuggestionText";

const writtenAria = (given: object) =>
  Object.fromEntries(
    Object.keys(given)
      .filter((key) => ariaKey.test(key))
      .map((key): [string, unknown] => [key, Reflect.get(given, key)])
      .filter(([, value]) => isWritten(value))
      .map(([key, value]) => [ariaName(key), ariaValue(key, value)]),
  );

function withFallback(
  given: Readonly<Record<string, unknown>>,
  fallback: Readonly<Record<`aria-${string}`, () => unknown>>,
) {
  const filled = Object.entries(fallback).map(
    ([name, make]) =>
      [name, { enumerable: true, get: () => givenUnder(given, name) ?? make() }] as const,
  );
  return merge(given, Object.defineProperties({}, Object.fromEntries(filled)));
}

export type MentionsFieldProps = {
  readonly of: MentionsProps & { readonly singleLine: boolean };
  readonly root: object;
  readonly part: (name: FieldPart, given?: GivenToPart) => object;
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
  readonly onSubmitted: (id: unknown) => void;
  readonly controlRef: (element: MentionsControl) => void;
};

const boxKeys: ReadonlySet<PropertyKey> = new Set([
  ...handledKeys,
  ...inputFieldKeys,
  ...inputWrapperKeys,
  "dir",
]);

export function MentionsField(props: MentionsFieldProps): JSX.Element {
  const { of, root, part, content, store } = untrack(() => ({ ...props }));
  const popover = usePopover("Mentions");
  const box = omit(root as Record<string, unknown>, (key) => !boxKeys.has(key));
  const handedOn = omit(
    root as Record<string, unknown>,
    (key) => boxKeys.has(key) || ariaKey.test(String(key)),
  );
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
  let control: MentionsControl | undefined;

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

  const follow = (field: MentionsControl) => {
    if (content.select(selectionOf(field))) props.setSuggests(true);
  };
  onSettled(() => {
    const page = control?.ownerDocument;
    if (page === undefined) return undefined;
    const listening = new AbortController();
    page.addEventListener(
      "selectionchange",
      () => {
        const field = control;
        if (field?.matches(":focus") === true) untrack(() => follow(field));
      },
      { signal: listening.signal },
    );
    return () => listening.abort();
  });

  const editing = createMentionsEditing(content, store, {
    of,
    singleLine: () => of.singleLine,
    configs: () => props.configs,
    canInteract: () => props.canInteract,
    ghost: () => props.ghost,
    setSuggests: props.setSuggests,
    onSubmitted: props.onSubmitted,
  });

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
    const ofTheApp = merge(handedOn, () => writtenAria(root), part("field"));
    const ownRef = ownFieldRef(of);
    const own = withFallback(ofTheApp, {
      "aria-busy": () => (of.loading ? "true" : undefined),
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
      get defaultValue() {
        return content.text().plain;
      },
      get value() {
        return content.shown();
      },
      ref: (element: MentionsControl) => {
        control = element;
        content.forgetComposing();
        props.controlRef(element);
        giveRef(untrack(ownRef), element);
      },
      ...editing,
      onCompositionStart: (event: On<CompositionEvent>) => {
        content.select(selectionOf(event.currentTarget));
        content.startComposing();
        callHandler(of.onCompositionStart, event);
      },
      onCompositionEnd: (event: On<CompositionEvent>) => {
        content.endComposing();
        callHandler(of.onCompositionEnd, event);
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
