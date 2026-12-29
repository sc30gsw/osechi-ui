import { createMask, formatMask } from "@osechi/primitives";
import { createEffect, onCleanup, untrack } from "solid-js";
import { afterFormReset } from "#/src/after-form-reset.ts";
import { ifLoaded } from "#/src/if-loaded.ts";
import type { MaskInputFormat, MaskInputPattern, MaskInputTokens } from "#/src/mask-types.ts";
import { newestOf } from "#/src/newest-of.ts";

type MaskedTextProps = {
  readonly mask: MaskInputPattern;
  readonly tokens?: MaskInputTokens;
  readonly modify?: (rawValue: string) => Partial<MaskInputFormat> | undefined;
  readonly slotChar?: string | null;
  readonly alwaysShowMask?: boolean;
  readonly showMaskOnFocus?: boolean;
  readonly transform?: (char: string) => string;
  readonly autoClear?: boolean;
  readonly value?: string | null;
  readonly defaultValue?: string | null;
  readonly onChange?: (value: string) => void;
  readonly onChangeRaw?: (rawValue: string, maskedValue: string) => void;
  readonly onComplete?: (maskedValue: string, rawValue: string) => void;
};

export function createMaskedText(props: MaskedTextProps) {
  let input: HTMLInputElement | undefined;
  let known: string | undefined;
  let answersAnEdit = false;
  let typedEarly = false;
  let textHeard: string | undefined;
  const gone = new AbortController();
  onCleanup(() => gone.abort());
  const held = () =>
    newestOf(
      () => props.value,
      () => undefined,
    ) ?? undefined;
  const atTheStart = () => ifLoaded(() => props.value ?? props.defaultValue) ?? "";
  const textAtTheStart = untrack(() => formatMask(props.value ?? props.defaultValue ?? "", props));
  const mask = createMask({
    mask: () => props.mask,
    tokens: () => props.tokens,
    slotChar: () => props.slotChar,
    alwaysShowMask: () => props.alwaysShowMask,
    showMaskOnFocus: () => props.showMaskOnFocus,
    autoClear: () => props.autoClear,
    get modify() {
      return props.modify;
    },
    get transform() {
      return props.transform;
    },
    onChangeRaw: (raw, text) => {
      known = raw;
      answersAnEdit = true;
      try {
        props.onChangeRaw?.(raw, text);
        props.onChange?.(raw);
      } finally {
        queueMicrotask(() => {
          if (!gone.signal.aborted) put(untrack(held));
          answersAnEdit = false;
        });
      }
    },
    onComplete: (text, raw) => props.onComplete?.(text, raw),
  });
  const put = (raw: string | undefined) => {
    if (raw === undefined || raw === known) return;
    const keepsTheCaret =
      answersAnEdit && raw.length === known?.length && input?.matches(":focus") === true;
    const caret = input?.selectionStart ?? 0;
    known = raw;
    mask.setValue(raw);
    if (keepsTheCaret) input?.setSelectionRange(caret, caret);
  };
  createEffect(
    () => props.value ?? undefined,
    (value) => {
      if (known !== undefined && value !== known && value === textHeard) props.onChange?.(known);
      else if (value !== undefined) put(value);
      else if (known === undefined && !typedEarly) put(untrack(atTheStart));
    },
  );
  afterFormReset(
    () => input,
    () => input?.form,
    () => {
      known = undefined;
      put(untrack(() => held() ?? atTheStart()));
    },
  );
  return {
    adopt: (element: HTMLInputElement) => {
      input = element;
      typedEarly = element.value !== element.defaultValue;
      mask.ref(element);
    },
    hearText: () => {
      textHeard = input?.value;
      queueMicrotask(() => {
        textHeard = undefined;
      });
    },
    reset: mask.reset,
    textAtTheStart,
  };
}
