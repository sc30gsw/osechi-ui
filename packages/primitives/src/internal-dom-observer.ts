import { lookUp } from "#/src/internal-browser-api.ts";
import { disposeAll } from "#/src/internal-listener.ts";
import { isShadowRoot, viewOf } from "#/src/internal-node.ts";

export const observerNames = Object.freeze([
  "IntersectionObserver",
  "MutationObserver",
  "ResizeObserver",
] as const);

type ObserverName = (typeof observerNames)[number];

type Kinds = {
  IntersectionObserver: { init: IntersectionObserverInit; entry: IntersectionObserverEntry };
  MutationObserver: { init: MutationObserverInit; entry: MutationRecord };
  ResizeObserver: { init: ResizeObserverOptions; entry: ResizeObserverEntry };
};

type Observer<N extends ObserverName> = {
  observe(target: Node, init?: Kinds[N]["init"]): void;
  disconnect(): void;
};

type ObserverReport<N extends ObserverName> = (
  entries: Kinds[N]["entry"][],
  observer: Observer<N>,
) => void;

type ObserverClass<N extends ObserverName> = new (
  callback: ObserverReport<N>,
  init?: Kinds[N]["init"],
) => Observer<N>;

export function observe<N extends ObserverName>(
  name: N,
  target: Node,
  init: Kinds[N]["init"] | undefined,
  onEntries: ObserverReport<N>,
): () => void {
  const Observer = lookUp(viewOf(target), name) as ObserverClass<N> | undefined;
  if (!Observer) return () => undefined;
  const constructedWith = name === "IntersectionObserver";
  const observer = new Observer(onEntries, constructedWith ? init : undefined);
  observer.observe(target, constructedWith ? undefined : init);
  return () => observer.disconnect();
}

function treesAround(node: Node): Node[] {
  const root = node.getRootNode();
  return isShadowRoot(root) ? [root, ...treesAround(root.host)] : [root];
}

export function watchTreesAround(node: Node, onChange: () => void): () => void {
  return disposeAll(
    treesAround(node).map((tree) =>
      observe("MutationObserver", tree, { childList: true, subtree: true }, onChange),
    ),
  );
}
