import type { JSX } from "@solidjs/web";

const sharedPortalNode = "data-osechi-shared-portal-node";

export type PortalNodeOptions = {
  readonly class?: string;
  readonly style?: JSX.CSSProperties | string;
  readonly id?: string;
};

export function createPortalNode(given: PortalNodeOptions): HTMLElement {
  const node = document.createElement("div");
  node.setAttribute("data-portal", "true");
  if (typeof given.class === "string")
    node.classList.add(...given.class.split(" ").filter(Boolean));
  if (typeof given.style === "string") node.style.cssText = given.style;
  else if (typeof given.style === "object") Object.assign(node.style, given.style);
  if (typeof given.id === "string") node.setAttribute("id", given.id);
  return node;
}

export function elementMatching(selector: string): HTMLElement | null {
  try {
    return document.querySelector<HTMLElement>(selector);
  } catch {
    return null;
  }
}

export function sharedNodeOf(given: PortalNodeOptions): HTMLElement {
  const existing = elementMatching(`[${sharedPortalNode}]`);
  if (existing !== null) return existing;
  const node = createPortalNode(given);
  node.setAttribute(sharedPortalNode, "true");
  document.body.append(node);
  return node;
}
