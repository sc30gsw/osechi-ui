import { type Accessor, createMemo, createSignal, onCleanup } from "solid-js";

export type Serialize = (value: unknown, replacer: null, space: number) => string;

type JsonTextOptions = {
  readonly value: Accessor<string | undefined>;
  readonly defaultValue: Accessor<string | undefined>;
  readonly deserialize: Accessor<typeof JSON.parse>;
};

type Read = { readonly value: unknown };

function readBy(deserialize: typeof JSON.parse, text: string): Read | undefined {
  try {
    return { value: deserialize(text) };
  } catch {
    return undefined;
  }
}

const isBlank = (text: string) => text.trim() === "";

export function createJsonText({ value, defaultValue, deserialize }: JsonTextOptions) {
  const [focused, setFocused] = createSignal(false);
  const [left, setLeft] = createSignal<string>();
  const gone = new AbortController();
  onCleanup(() => gone.abort());
  let field: HTMLTextAreaElement | undefined;
  const readAfterTheReset = ({ target }: Event) => {
    if (target === field?.form) setTimeout(() => setLeft(field?.value));
  };
  const text = () => value() ?? left() ?? defaultValue() ?? "";
  return {
    invalid: createMemo(
      () => !focused() && !isBlank(text()) && readBy(deserialize(), text()) === undefined,
    ),
    enter: () => {
      setFocused(true);
    },
    leave: (element: HTMLTextAreaElement) => {
      field = element;
      setFocused(false);
      setLeft(element.value);
      element
        .getRootNode()
        .addEventListener("reset", readAfterTheReset, { capture: true, signal: gone.signal });
    },
    laidOut: (from: string, serialize: Serialize, indentSpaces: number) => {
      const read = isBlank(from) ? undefined : readBy(deserialize(), from);
      return read && serialize(read.value, null, indentSpaces);
    },
  };
}
