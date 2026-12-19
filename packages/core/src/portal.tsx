import { Portal as Mounted, type JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, onSettled, Show, untrack } from "solid-js";
import { mountFor, type PortalNodeOptions } from "#/src/portal-node.ts";
import { defaultsOf, withDefaults } from "#/src/parts.ts";

/** @public */
export type PortalProps = PortalNodeOptions & {
  /** Where the children are rendered: an element, or a selector for the first element that matches it. A selector that matches nothing, or is not a valid selector, falls back to a node the portal creates and appends to the body. Unless given, the children go to a node the portal creates. Changing it to another node renders the children again there, so their state starts over. `class`, `style` and `id` are read when the portal makes a node, and the shared node keeps those of the portal that made it. */
  target?: HTMLElement | string;
  /** When `target` is not given, every portal shares one node in the body, marked `data-osechi-shared-portal-node`; `false` gives each portal a node of its own and removes it with the portal. */
  reuseTargetNode?: boolean;
  /** Receives the node the children are rendered in, each time it is a new one. */
  ref?: (node: HTMLElement) => void;
  children: JSX.Element;
};

const defaults = defaultsOf<PortalProps>("Portal")({ reuseTargetNode: true });

/** @public */
export function Portal(rawProps: PortalProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const [bodyReady, setBodyReady] = createSignal(false);
  const placement = createMemo(
    () => ({ target: props.target, reuseTargetNode: props.reuseTargetNode }),
    {
      equals: (before, now) =>
        before.target === now.target && before.reuseTargetNode === now.reuseTargetNode,
    },
  );

  onSettled(() => {
    if (document.body) {
      setBodyReady(true);
      return;
    }
    const waiting = new MutationObserver(() => {
      if (!document.body) return;
      waiting.disconnect();
      setBodyReady(true);
    });
    waiting.observe(document.documentElement, { childList: true });
    return () => waiting.disconnect();
  });

  const mount = createMemo(
    () =>
      bodyReady()
        ? mountFor(
            placement(),
            untrack(() => ({ class: props.class, style: props.style, id: props.id })),
          )
        : undefined,
    { equals: (before, now) => before?.node === now?.node },
  );

  createEffect(mount, (made) => {
    if (made === undefined) return;
    untrack(() => props.ref)?.(made.node);
    return () => {
      if (made.owned) made.node.remove();
    };
  });

  return (
    <Show when={mount()} keyed>
      {(made) => <Mounted mount={made.node}>{props.children}</Mounted>}
    </Show>
  );
}
