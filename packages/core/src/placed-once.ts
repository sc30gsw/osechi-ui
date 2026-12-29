import { isServer, type JSX } from "@solidjs/web";
import { onCleanup } from "solid-js";

export function createPlacedOnce() {
  const inUse = new WeakSet<Node>();
  const placed = (content: JSX.Element | (() => JSX.Element)): JSX.Element => {
    if (Array.isArray(content)) return content.map(placed);
    if (typeof content === "function") {
      return (() => placed(content())) as unknown as JSX.Element;
    }
    if (isServer || !(content instanceof Node)) return content;
    if (inUse.has(content)) return content.cloneNode(true) as unknown as JSX.Element;
    inUse.add(content);
    onCleanup(() => inUse.delete(content));
    return content;
  };
  return placed;
}
