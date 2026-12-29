import { isServer, type JSX } from "@solidjs/web";
import { createSignal, isHydrating, onSettled, Show } from "solid-js";

export function KeptUntilHydrated(props: { readonly children: JSX.Element }) {
  const [awaitsHydration, setAwaitsHydration] = createSignal(isServer || isHydrating());
  onSettled(() => {
    setAwaitsHydration(false);
  });
  return (
    <Show when={awaitsHydration()}>
      <span hidden>{props.children}</span>
    </Show>
  );
}
