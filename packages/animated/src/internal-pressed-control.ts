const controls =
  'a[href], button, input, select, textarea, label, summary, audio, video, iframe, [contenteditable]:not([contenteditable="false"]), [tabindex], [role="button"], [role="link"], [role="slider"], [role="switch"], [role="tab"], [role^="menuitem"], [role="option"], [data-holds-details]';

function pathInside(event: Event, card: Element): readonly EventTarget[] | undefined {
  const path = event.composedPath();
  const end = path.indexOf(card);
  return end === -1 ? undefined : path.slice(0, end);
}

export function isInside(event: Event, card: Element): boolean {
  return pathInside(event, card) !== undefined;
}

const isElement = (node: EventTarget): node is Element => "matches" in node;

const isControl = (node: EventTarget) => isElement(node) && node.matches(controls);

export function isPressOfAControl(event: Event, card: Element): boolean {
  return pathInside(event, card)?.some(isControl) ?? false;
}

export function isPressOfTheCardItself(event: Event, card: Element): boolean {
  const path = pathInside(event, card);
  return path !== undefined && !path.some(isControl);
}

export function selectsText(card: Element): boolean {
  const selection = card.ownerDocument.getSelection();
  return selection !== null && !selection.isCollapsed && selection.containsNode(card, true);
}
