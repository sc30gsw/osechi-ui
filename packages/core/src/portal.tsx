import { createMutationObserverTarget } from "@osechi/primitives";
import { Portal as Mounted, type JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, onSettled, Show, untrack } from "solid-js";
import { mountFor, type PortalNodeOptions } from "#/src/portal-node.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type PortalProps = PortalNodeOptions & {
  /** Where the children are rendered: an element, or a selector for the first element that matches it. A selector that matches nothing renders nothing, also once an element that matches comes, until `target` changes. A string that is not a valid selector falls back to a node the portal creates and appends to the body. Unless given, or given an empty string, the children go to a node the portal creates. A portal that needs a body waits for one, and a portal given an element or a valid selector does not. Changing it to another node renders the children again there, so their state starts over. */
  target?: HTMLElement | string;
  /** When `target` is not given, or is an empty string, every portal shares one node in the body, marked `data-osechi-shared-portal-node`, which takes no `class`, `style` or `id`; `false` gives each portal a node of its own and removes it with the portal. */
  reuseTargetNode?: boolean;
  /** Receives the node the children are rendered in, each time it is a new one. */
  ref?: (node: HTMLElement) => void;
  children: JSX.Element;
};

const defaults = defaultsOf<PortalProps>("Portal")({ reuseTargetNode: true });

/** @public */
export function Portal(rawProps: PortalProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const [mountAttempts, setMountAttempts] = createSignal(0);
  const attemptMount = () => {
    setMountAttempts((attempts) => attempts + 1);
  };
  const placement = createMemo(
    () => {
      const target = props.target || undefined;
      return { target, shared: target === undefined && props.reuseTargetNode };
    },
    {
      equals: (before, now) => before.target === now.target && before.shared === now.shared,
    },
  );

  onSettled(attemptMount);

  const mount = createMemo(
    () =>
      mountAttempts() > 0
        ? mountFor(
            placement(),
            untrack(() => ({ class: props.class, style: props.style, id: props.id })),
          )
        : undefined,
    { equals: (before, now) => before?.node === now?.node },
  );

  createMutationObserverTarget(
    () => {
      if (document.body) attemptMount();
    },
    { childList: true },
    () => (mountAttempts() > 0 && !mount() ? document.documentElement : undefined),
  );

  createEffect(mount, (made) => {
    if (!made?.node) return;
    const { node, owned } = made;
    untrack(() => props.ref)?.(node);
    return () => {
      if (owned) node.remove();
    };
  });

  return (
    <Show when={mount()?.node} keyed>
      {(node) => <Mounted mount={node}>{props.children}</Mounted>}
    </Show>
  );
}

Portal.extend = extend<PortalProps>;
Portal.withProps = withProps(Portal);
