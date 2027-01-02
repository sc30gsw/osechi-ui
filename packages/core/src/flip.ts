import { type Accessor, createEffect, createSignal, isPending, latest } from "solid-js";

type Asked = { readonly value: boolean };

export function createFlip(value: Accessor<boolean>, set: (next: boolean) => void) {
  let unanswered: Asked | undefined;
  const [asked, setAsked] = createSignal<Asked | undefined>(undefined);
  createEffect(
    () => ({ asked: asked(), waits: isPending(value) }),
    ({ waits }) => {
      if (!waits) unanswered = undefined;
    },
  );
  return () => {
    unanswered = { value: !(unanswered ? unanswered.value : latest(value)) };
    setAsked(unanswered);
    set(unanswered.value);
  };
}
