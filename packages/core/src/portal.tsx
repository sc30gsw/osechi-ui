import { Portal as Mounted, type JSX } from "@solidjs/web";
import { createSignal, onSettled, Show, untrack } from "solid-js";
import {
  createPortalNode,
  elementMatching,
  type PortalNodeOptions,
  sharedNodeOf,
} from "#/src/portal-node.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

export type PortalProps = PortalNodeOptions & {
  /** Where the children are rendered: an element, or a selector for the first element that matches it. A selector that matches nothing, or is not a valid selector, falls back to a node the portal creates and appends to the body. Unless given, the children go to a node the portal creates. */
  target?: HTMLElement | string;
  /** When `target` is not given, every portal shares one node in the body, marked `data-osechi-shared-portal-node`; `false` gives each portal a node of its own and removes it with the portal. */
  reuseTargetNode?: boolean;
  /** Receives the node the children are rendered in, once it exists. */
  ref?: (node: HTMLElement) => void;
  children: JSX.Element;
};

const defaults = defaultsOf<PortalProps>("Portal")({ reuseTargetNode: true });

export function Portal(rawProps: PortalProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const [node, setNode] = createSignal<HTMLElement | undefined>();
  const mountIn = (mount: HTMLElement) => {
    setNode(mount);
    untrack(() => props.ref)?.(mount);
  };

  onSettled(() => {
    let created: HTMLElement | undefined;
    let waiting: MutationObserver | undefined;
    const place = (): boolean => {
      if (props.target === undefined && !document.body) return false;
      waiting?.disconnect();
      const given = { class: props.class, style: props.style, id: props.id };
      const target = props.target;
      if (target instanceof HTMLElement) {
        created = undefined;
        mountIn(target);
      } else if (typeof target === "string") {
        const found = elementMatching(target);
        const mount = found ?? createPortalNode(given);
        created = found === null ? mount : undefined;
        if (created) document.body.append(created);
        mountIn(mount);
      } else if (props.reuseTargetNode) {
        created = undefined;
        mountIn(sharedNodeOf(given));
      } else {
        created = createPortalNode(given);
        document.body.append(created);
        mountIn(created);
      }
      return true;
    };
    if (!place()) {
      waiting = new MutationObserver(place);
      waiting.observe(document.documentElement, { childList: true });
    }
    return () => {
      waiting?.disconnect();
      created?.remove();
    };
  });

  return (
    <Show when={node()}>{(mount) => <Mounted mount={mount()}>{props.children}</Mounted>}</Show>
  );
}

Portal.extend = extend<PortalProps>;
Portal.withProps = withProps(Portal);
