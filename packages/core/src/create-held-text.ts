import { callHandler } from "#/src/call-handler.ts";
import { caretIn, type HeldText, lookAfter, textToShow } from "#/src/held-text-states.ts";
import { isGiven } from "#/src/is-given.ts";
import { newestOf } from "#/src/newest-of.ts";

type HeldTextProps = {
  readonly value?: unknown;
  readonly onInput?: unknown;
  readonly onChange?: unknown;
  readonly onCompositionStart?: unknown;
  readonly onCompositionEnd?: unknown;
};

type TextControl = HTMLInputElement | HTMLTextAreaElement;

function textControlOf(event: Event): TextControl | undefined {
  const element = event.currentTarget;
  return element instanceof Element && element.matches("input, textarea")
    ? (element as TextControl)
    : undefined;
}

const erasesAhead = (event: Event) =>
  "inputType" in event && String(event.inputType).endsWith("Forward");

export function createHeldText(props: HeldTextProps) {
  let composing = false;
  const look = (control: TextControl, erasedAhead = false) => {
    if (composing || !control.isConnected) return;
    const held = newestOf(
      () => props.value,
      () => undefined,
    );
    if (!isGiven(held)) return;
    const text = textToShow(held as HeldText, control.value, control.type === "number");
    const typed = control.value;
    if (text === typed) return;
    const caret = control.matches(":focus") ? control.selectionEnd : null;
    control.value = text;
    if (caret === null) return;
    const at = erasedAhead ? caret : caretIn(text, typed, caret);
    control.setSelectionRange(at, at);
  };
  const lookAfterThe = (event: Event, heard: Parameters<typeof lookAfter>[0]) => {
    const control = textControlOf(event);
    if (control === undefined) return;
    const waitsForChange = isGiven(props.onChange) && !isGiven(props.onInput);
    const when = lookAfter(heard, { composing, waitsForChange });
    if (when === "now") queueMicrotask(() => look(control, erasesAhead(event)));
    if (when === "later") setTimeout(() => look(control));
  };
  return {
    onInput: (event: Event) => {
      callHandler(props.onInput, event);
      lookAfterThe(event, "input");
    },
    onChange: (event: Event) => {
      callHandler(props.onChange, event);
      lookAfterThe(event, "change");
    },
    onCompositionStart: (event: Event) => {
      composing = true;
      callHandler(props.onCompositionStart, event);
    },
    onCompositionEnd: (event: Event) => {
      composing = false;
      callHandler(props.onCompositionEnd, event);
      lookAfterThe(event, "compositionend");
    },
  };
}
