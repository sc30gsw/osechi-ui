import type { JSX } from "@solidjs/web";
import { classNamesIn } from "#/src/class-names.ts";

const sharedPortalNode = "data-osechi-shared-portal-node";

export type PortalNodeOptions = {
  /** The class of the node the portal creates. It is read when the portal makes the node, and the shared node keeps that of the portal that made it. */
  readonly class?: string;
  /** The style of the node the portal creates. It is read when the portal makes the node, and the shared node keeps that of the portal that made it. */
  readonly style?: JSX.CSSProperties | string;
  /** The id of the node the portal creates. It is read when the portal makes the node, and the shared node keeps that of the portal that made it. */
  readonly id?: string;
};

type PortalPlacement = {
  readonly target: HTMLElement | string | undefined;
  readonly shared: boolean;
};

type PortalMount =
  | { readonly node: null }
  | { readonly node: HTMLElement; readonly owned: boolean };

function createPortalNode(given: PortalNodeOptions): HTMLElement {
  const node = document.createElement("div");
  node.setAttribute("data-portal", "true");
  if (given.class !== undefined) node.classList.add(...classNamesIn(given.class));
  if (typeof given.style === "string") node.style.cssText = given.style;
  else
    for (const [name, value] of Object.entries(given.style ?? {})) {
      if (value !== undefined) node.style.setProperty(name, String(value));
    }
  if (given.id !== undefined) node.id = given.id;
  return node;
}

function elementMatching(selector: string): HTMLElement | null | undefined {
  try {
    return document.querySelector<HTMLElement>(selector);
  } catch {
    return undefined;
  }
}

function sharedNodeIn(body: HTMLElement, given: PortalNodeOptions): HTMLElement {
  const existing = document.querySelector<HTMLElement>(`[${sharedPortalNode}]`);
  if (existing !== null) return existing;
  const node = createPortalNode(given);
  node.setAttribute(sharedPortalNode, "true");
  body.append(node);
  return node;
}

export function mountFor(
  { target, shared }: PortalPlacement,
  given: PortalNodeOptions,
): PortalMount | undefined {
  const found = typeof target === "string" ? elementMatching(target) : target;
  if (found === null) return { node: null };
  if (found !== undefined) return { node: found, owned: false };
  const { body } = document;
  if (!body) return undefined;
  if (shared) return { node: sharedNodeIn(body, given), owned: false };
  const node = createPortalNode(given);
  body.append(node);
  return { node, owned: true };
}
