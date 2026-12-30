import { type Accessor, createMemo, createSignal, onCleanup } from "solid-js";
import { ifLoaded, isStillLoading } from "#/src/if-loaded.ts";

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
  } catch (error) {
    if (isStillLoading(error)) throw error;
    return undefined;
  }
}

const shownAs = (text: string) => text.replaceAll(/\r\n?/g, "\n");
const isBlank = (text: string) => text.trim() === "";

export function createJsonText({ value, defaultValue, deserialize }: JsonTextOptions) {
  const [focused, setFocused] = createSignal(false);
  const [edited, setEdited] = createSignal<string>();
  const gone = new AbortController();
  onCleanup(() => gone.abort());
  let field: HTMLTextAreaElement | undefined;
  let edits = 0;
  const showsTheDefault = (from: HTMLTextAreaElement) => from.value === shownAs(from.defaultValue);
  const forgetAfterTheReset = (event: Event) => {
    if (event.target !== field?.form) return;
    const editsBefore = edits;
    setTimeout(() => {
      if (event.defaultPrevented || field === undefined) return;
      const isUntouched = edits === editsBefore && showsTheDefault(field);
      setEdited(isUntouched ? undefined : field.value);
    });
  };
  const keep = (from: HTMLTextAreaElement, isEdited: boolean) => {
    field = from;
    if (isEdited) edits += 1;
    setEdited((before) =>
      isEdited || before !== undefined || !showsTheDefault(from) ? from.value : undefined,
    );
    from
      .getRootNode()
      .addEventListener("reset", forgetAfterTheReset, { capture: true, signal: gone.signal });
  };
  const text = () => value() ?? edited() ?? defaultValue() ?? "";
  return {
    invalid: createMemo(
      () => !focused() && !isBlank(text()) && readBy(deserialize(), text()) === undefined,
    ),
    setFocused,
    readEdit: (from: HTMLTextAreaElement) => {
      setFocused(from.matches(":focus"));
      keep(from, true);
    },
    readAtRest: (from: HTMLTextAreaElement) => keep(from, false),
    laidOut: (from: string, serialize: Accessor<Serialize>, indentSpaces: number) =>
      ifLoaded(() => {
        const read = isBlank(from) ? undefined : readBy(deserialize(), from);
        return read && serialize()(read.value, null, indentSpaces);
      }),
  };
}
