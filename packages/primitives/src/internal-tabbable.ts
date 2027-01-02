import type { Focusable } from "#/src/internal-focus.ts";
import { tabTargets } from "#/src/internal-focus-decisions.ts";
import { isHtmlElement, isHtmlOrSvgElement, isInputOfType } from "#/src/internal-node.ts";

const autofocus = "[data-autofocus]";
const inert = "inert";
const inertOrFreed = "[inert], dialog:modal";
const disabled = ":disabled";
const mediaWithControls = "audio[controls], video[controls]";
const tabindex = "tabindex";
const linkWithoutAPlaceToGo = "a:not([href], [tabindex], [contenteditable])";
const radio = "radio";

function isSlot(element: Element): element is HTMLSlotElement {
  return isHtmlElement(element) && element.localName === "slot";
}

function renderedChildren(element: Element): Iterable<Element> {
  if (element.shadowRoot) return element.shadowRoot.children;
  if (isSlot(element) && element.assignedNodes().length > 0) return element.assignedElements();
  return element.children;
}

function treeOrder(root: Element): Element[] {
  return Array.from(renderedChildren(root)).flatMap((element) => [element, ...treeOrder(element)]);
}

function isTabScope(element: Element): boolean {
  return element.shadowRoot !== null || isSlot(element);
}

function membersOfScope(parent: Element): Element[] {
  return Array.from(renderedChildren(parent)).flatMap((element) =>
    isTabScope(element) ? [element] : [element, ...membersOfScope(element)],
  );
}

function tabPosition(element: Element): number {
  return Number.parseInt(element.getAttribute(tabindex) ?? "", 10) || 0;
}

function navigationOrder(scope: Element, from: Element | undefined): Element[] {
  const members = membersOfScope(scope);
  const positive = members
    .filter((element) => tabPosition(element) > 0)
    .sort((left, right) => tabPosition(left) - tabPosition(right));
  const rest = members.filter((element) => tabPosition(element) <= 0);
  return [...positive, ...rest].flatMap((element) => {
    if (!isTabScope(element)) return [element];
    const inside = [element, ...navigationOrder(element, from)];
    const isSkipped = tabPosition(element) < 0 && (from === undefined || !inside.includes(from));
    return isSkipped ? [] : inside;
  });
}

function isEditingHost(element: Element): boolean {
  return (
    isHtmlElement(element) &&
    element.isContentEditable &&
    !(element.parentElement?.isContentEditable ?? false)
  );
}

function hasOwnTabStop(element: Element): boolean {
  return isEditingHost(element) || element.matches(mediaWithControls);
}

function isInert(element: Element): boolean {
  return element.closest(inertOrFreed)?.hasAttribute(inert) ?? false;
}

function isFocusable(element: Element): element is Focusable {
  return (
    isHtmlOrSvgElement(element) &&
    (element.tabIndex >= 0 || element.hasAttribute(tabindex) || hasOwnTabStop(element)) &&
    !element.matches(disabled) &&
    !isInert(element) &&
    element.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true })
  );
}

function isTabStop(element: Element): element is Focusable {
  return (
    isFocusable(element) &&
    !element.shadowRoot?.delegatesFocus &&
    !element.matches(linkWithoutAPlaceToGo) &&
    (element.tabIndex >= 0 || (!element.hasAttribute(tabindex) && hasOwnTabStop(element)))
  );
}

function radioGroupOf(element: Element, among: readonly Focusable[]): HTMLInputElement[] {
  if (!isInputOfType(element, radio) || element.name === "") {
    return [];
  }
  return among.filter(
    (other): other is HTMLInputElement =>
      isInputOfType(other, radio) &&
      other.name === element.name &&
      other.form === element.form &&
      other.getRootNode() === element.getRootNode(),
  );
}

function representativeOf(
  group: readonly HTMLInputElement[],
  backwards: boolean,
): HTMLInputElement | undefined {
  return group.find((member) => member.checked) ?? (backwards ? group.at(-1) : group[0]);
}

export function tabStops(container: Element, backwards: boolean, from?: Element): Focusable[] {
  const stops = navigationOrder(container, from).filter(isTabStop);
  const groupLeft = from === undefined ? [] : radioGroupOf(from, stops);
  const kept = stops.filter((element) => {
    if (element === from) return true;
    const group = radioGroupOf(element, stops);
    if (group.length === 0) return true;
    return (
      !group.some((member) => groupLeft.includes(member)) &&
      representativeOf(group, backwards) === element
    );
  });
  return backwards ? kept.reverse() : kept;
}

export function tabTargetsFrom(
  container: Element,
  from: Element,
  backwards: boolean,
): readonly Element[] {
  const tree = treeOrder(container);
  const at = tree.indexOf(from);
  const past = new Set(backwards ? tree.slice(0, Math.max(at, 0)) : tree.slice(at + 1));
  return tabTargets<Element>(tabStops(container, backwards, from), from, (stop) => past.has(stop));
}

export function initialFocusCandidates(container: Element): Focusable[] {
  const inside = treeOrder(container);
  return [
    ...[container, ...inside].filter((element) => element.matches(autofocus)).filter(isFocusable),
    ...tabStops(container, false),
    ...inside.filter(isFocusable),
  ];
}
