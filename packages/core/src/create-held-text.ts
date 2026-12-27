import { merge } from "solid-js";
import { callHandlerWith, isEvent } from "#/src/call-handler.ts";
import { type Hearing, type HeldText, lookAfter, textToShow } from "#/src/held-text-states.ts";
import { isGiven } from "#/src/is-given.ts";
import { newestOf } from "#/src/newest-of.ts";

type HeldTextProps = {
  readonly value?: HeldText | null;
  readonly onInput?: unknown;
  readonly onChange?: unknown;
  readonly onCompositionStart?: unknown;
  readonly onCompositionEnd?: unknown;
};

type HandlerName = Exclude<keyof HeldTextProps, "value">;

type TextControl = HTMLInputElement | HTMLTextAreaElement;

export const textPutBack = "osechi-text-put-back";

function textControlOf({ currentTarget }: Event): TextControl | undefined {
  const target = currentTarget as Partial<TextControl> | null;
  return target?.matches?.('input:not([type="file"]), textarea') === true
    ? (target as TextControl)
    : undefined;
}

const erasesAhead = (event: Event) =>
  "inputType" in event && String(event.inputType).endsWith("Forward");

export function createHeldText(
  props: HeldTextProps,
  handlers: () => Omit<HeldTextProps, "value"> = () => ({}),
) {
  const given = merge(props, handlers);
  let composedIn: TextControl | undefined;
  const look = (control: TextControl, erasedAhead = false) => {
    if (composedIn === control || !control.isConnected) return;
    const held = newestOf(
      () => props.value,
      () => undefined,
    );
    const typed = control.value;
    const text = textToShow(held ?? undefined, typed, control.type === "number");
    if (text === typed) return;
    const caret = control.matches(":focus") ? control.selectionEnd : null;
    control.value = text;
    control.dispatchEvent(new Event(textPutBack));
    if (caret === null) return;
    const at = Math.max(0, erasedAhead ? caret : control.value.length - typed.length + caret);
    control.setSelectionRange(at, at);
  };
  const lookAfterThe = (event: Event, control: TextControl, heard: Hearing) => {
    const decides = isGiven(props.onInput) || isGiven(props.onChange) ? props : given;
    const when = lookAfter(heard, {
      composing: composedIn === control,
      looksAfterEdits: isGiven(decides.onInput) && !isGiven(decides.onChange),
      unfinished: control.validity.badInput,
    });
    if (when === "now") queueMicrotask(() => look(control, erasesAhead(event)));
    if (when === "later") setTimeout(() => look(control));
  };
  const around =
    (name: HandlerName, heard: (event: Event, control: TextControl) => void) =>
    (...called: readonly unknown[]) => {
      const [event] = called;
      const control = isEvent(event) ? textControlOf(event) : undefined;
      callHandlerWith(given[name], called);
      if (control !== undefined) heard(event as Event, control);
    };
  const onInput = around("onInput", (event, control) => lookAfterThe(event, control, "input"));
  const onChange = around("onChange", (event, control) => lookAfterThe(event, control, "change"));
  const composition = {
    onCompositionStart: around("onCompositionStart", (_event, control) => {
      composedIn = control;
    }),
    onCompositionEnd: around("onCompositionEnd", (event, control) => {
      composedIn = undefined;
      lookAfterThe(event, control, "compositionend");
    }),
  };
  return () => ({
    ...composition,
    ...(isGiven(given.onInput) ? { onInput } : {}),
    ...(isGiven(given.onChange) ? { onChange } : {}),
  });
}
