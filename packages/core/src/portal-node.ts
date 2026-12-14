import type { JSX } from "@solidjs/web";

const sharedPortalNode = "data-osechi-shared-portal-node";

export type PortalNodeOptions = {
  readonly class?: string;
  readonly style?: JSX.CSSProperties | string;
  readonly id?: string;
};

export type PortalPlacement = {
  readonly target: HTMLElement | string | undefined;
  readonly reuseTargetNode: boolean | undefined;
};

export type PortalMount = { readonly node: HTMLElement; readonly owned: boolean };

export function createPortalNode(given: PortalNodeOptions): HTMLElement {
  const node = document.createElement("div");
  node.setAttribute("data-portal", "true");
  if (given.class !== undefined) node.classList.add(...given.class.split(" ").filter(Boolean));
  if (typeof given.style === "string") node.style.cssText = given.style;
  else
    for (const [name, value] of Object.entries(given.style ?? {})) {
      node.style.setProperty(name, String(value));
    }
  if (given.id !== undefined) node.id = given.id;
  return node;
}

export function elementMatching(selector: string): HTMLElement | null {
  try {
    return document.querySelector<HTMLElement>(selector);
  } catch {
    return null;
  }
}

function sharedNodeOf(given: PortalNodeOptions): HTMLElement {
  const existing = elementMatching(`[${sharedPortalNode}]`);
  if (existing !== null) return existing;
  const node = createPortalNode(given);
  node.setAttribute(sharedPortalNode, "true");
  document.body.append(node);
  return node;
}

export function mountFor(where: PortalPlacement, given: PortalNodeOptions): PortalMount {
  const { target } = where;
  if (target instanceof HTMLElement) return { node: target, owned: false };
  if (typeof target === "string") {
    const found = elementMatching(target);
    if (found !== null) return { node: found, owned: false };
  } else if (where.reuseTargetNode) {
    return { node: sharedNodeOf(given), owned: false };
  }
  const node = createPortalNode(given);
  document.body.append(node);
  return { node, owned: true };
}
