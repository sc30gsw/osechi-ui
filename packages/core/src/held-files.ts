import { type Accessor, createEffect, onCleanup, untrack } from "solid-js";

function put(input: HTMLInputElement, files: readonly File[]): void {
  const held = [...(input.files ?? [])];
  if (held.length === files.length && held.every((file, index) => file === files[index])) return;
  if (files.length === 0) {
    input.value = "";
    return;
  }
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  Reflect.set(input, "files", transfer.files);
}

export const filesOf = (value: File | File[] | null | undefined): File[] => [value ?? []].flat();

export function createHeldFiles(files: Accessor<readonly File[]>) {
  let input: HTMLInputElement | undefined;
  const gone = new AbortController();
  const show = (shown: readonly File[]) => {
    if (input !== undefined) put(input, shown);
  };
  const showAfterTheEvent = () => {
    setTimeout(() => show(untrack(files)));
  };
  const showAfterTheReset = ({ target }: Event) => {
    if (target === input?.form) showAfterTheEvent();
  };
  createEffect(files, (shown) => {
    show(shown);
    input
      ?.getRootNode()
      .addEventListener("reset", showAfterTheReset, { capture: true, signal: gone.signal });
  });
  onCleanup(() => gone.abort());
  return {
    ref: (element: HTMLInputElement) => {
      input = element;
    },
    showAfterTheEvent,
  };
}
