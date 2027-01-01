import type { JSX } from "@solidjs/web";

type CrumbLink = {
  readonly link: HTMLElement | undefined;
  readonly label: Node[];
};

const pressable = "a[href], button, [role='link'], [role='button']";
const turnedOff = ":disabled, [data-disabled], [aria-disabled='true']";

const carried = new Set([
  "aria-current",
  "aria-description",
  "aria-label",
  "dir",
  "download",
  "href",
  "hreflang",
  "lang",
  "ping",
  "referrerpolicy",
  "rel",
  "target",
  "title",
]);

const nodesOf = (content: JSX.Element): readonly Node[] => {
  if (Array.isArray(content)) return content.flatMap(nodesOf);
  return content instanceof Node ? [content] : [new Text(`${content as string | number}`)];
};

function copyOf(nodes: readonly Node[]): DocumentFragment {
  const copy = new DocumentFragment();
  copy.append(...nodes.map((node) => node.cloneNode(true)));
  for (const each of copy.querySelectorAll("[id]")) each.removeAttribute("id");
  return copy;
}

const pressablesIn = (node: Node): readonly HTMLElement[] => {
  if (!(node instanceof HTMLElement)) return [];
  return node.matches(pressable) ? [node] : [...node.querySelectorAll<HTMLElement>(pressable)];
};

export function linksOf(content: JSX.Element): readonly CrumbLink[] {
  const nodes = nodesOf(content);
  const links = nodes.flatMap(pressablesIn);
  if (links.length > 1) {
    return links.map((link) => ({ link, label: [...copyOf([...link.childNodes]).childNodes] }));
  }
  const copy = copyOf(nodes);
  const own = copy.querySelector(pressable);
  own?.replaceWith(...own.childNodes);
  return [{ link: links[0], label: [...copy.childNodes] }];
}

export const isOff = (link: Element) => link.matches(turnedOff);

export const attributesOf = (link: Element): Readonly<Record<string, string>> =>
  Object.fromEntries(
    [...link.attributes]
      .filter(({ name }) => carried.has(name))
      .map(({ name, value }) => [name, value]),
  );

const opensElsewhere = ({ altKey, ctrlKey, metaKey, shiftKey }: MouseEvent) =>
  altKey || ctrlKey || metaKey || shiftKey;

export function pressInstead(link: HTMLElement, event: MouseEvent): void {
  if (link.localName === "a" && opensElsewhere(event)) return;
  event.preventDefault();
  link.dispatchEvent(new MouseEvent("click", event));
}
