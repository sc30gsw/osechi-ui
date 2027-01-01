import { lookUp } from "#/src/internal-browser-api.ts";
import { disposeAll } from "#/src/internal-listener.ts";
import { type BrowserWindow, isNode, isShadowRoot, viewOf } from "#/src/internal-node.ts";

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

type Watched = Node | readonly [Node, ...Node[]];

function nodesIn(target: Watched): readonly [Node, ...Node[]] {
  return isNode(target) ? [target] : target;
}

export function observe<N extends ObserverName>(
  name: N,
  target: Watched,
  init: Kinds[N]["init"] | undefined,
  onEntries: ObserverReport<N>,
  given?: BrowserWindow,
): () => void {
  const targets = nodesIn(target);
  const Observer = lookUp(given ?? viewOf(targets[0]), name) as ObserverClass<N> | undefined;
  if (!Observer) return () => undefined;
  const constructedWith = name === "IntersectionObserver";
  const observer = new Observer(onEntries, constructedWith ? init : undefined);
  for (const each of targets) observer.observe(each, constructedWith ? undefined : init);
  return () => observer.disconnect();
}

function treesAround(element: Element): Node[] {
  const root = element.getRootNode();
  return isShadowRoot(root) ? [root, ...treesAround(root.host)] : [element.ownerDocument];
}

export function watchTreesAround(element: Element, onChange: () => void): () => void {
  return disposeAll(
    treesAround(element).map((tree) =>
      observe("MutationObserver", tree, { childList: true, subtree: true }, onChange),
    ),
  );
}
