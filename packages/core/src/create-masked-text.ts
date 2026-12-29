import { createMask, formatMask } from "@osechi/primitives";
import { createEffect, onCleanup, untrack } from "solid-js";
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
  const gone = new AbortController();
  onCleanup(() => gone.abort());
  const held = () =>
    newestOf(
      () => props.value,
      () => undefined,
    ) ?? undefined;
  const atTheStart = () => ifLoaded(() => props.value ?? props.defaultValue) ?? "";
  const textAtTheStart = untrack(() => formatMask(atTheStart(), props));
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
      props.onChangeRaw?.(raw, text);
      props.onChange?.(raw);
      queueMicrotask(() => {
        if (!gone.signal.aborted) put(untrack(held));
      });
    },
    onComplete: (text, raw) => props.onComplete?.(text, raw),
  });
  const put = (raw: string | undefined) => {
    if (raw === undefined || raw === known) return;
    known = raw;
    mask.setValue(raw);
  };
  createEffect(
    () => props.value ?? undefined,
    (value) => {
      if (value !== undefined) put(value);
      else if (known === undefined && input?.value === textAtTheStart) put(untrack(atTheStart));
    },
  );
  const readAfterTheReset = ({ target }: Event) => {
    if (target !== input?.form) return;
    setTimeout(() => {
      if (gone.signal.aborted) return;
      known = undefined;
      put(untrack(() => held() ?? props.defaultValue ?? ""));
    });
  };
  return {
    adopt: (element: HTMLInputElement) => {
      input = element;
      mask.ref(element);
      document.addEventListener("reset", readAfterTheReset, {
        capture: true,
        signal: gone.signal,
      });
    },
    reset: mask.reset,
    textAtTheStart,
  };
}
