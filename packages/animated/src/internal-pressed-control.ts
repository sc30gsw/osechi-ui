const controls =
  'a[href], button, input, select, textarea, label, summary, audio, video, iframe, [contenteditable]:not([contenteditable="false"]), [tabindex], [role="button"], [role="link"], [role="slider"], [role="switch"], [role="tab"], [role^="menuitem"], [role="option"], [data-holds-details]';

const isElement = (node: EventTarget): node is Element => "matches" in node;

const isControl = (node: EventTarget) => isElement(node) && node.matches(controls);

export function placeInside(event: Event, card: Element): "control" | "card" | undefined {
  const path = event.composedPath();
  const end = path.indexOf(card);
  if (end === -1) return undefined;
  return path.slice(0, end).some(isControl) ? "control" : "card";
}

export function selectsText(card: Element): boolean {
  const selection = card.ownerDocument.getSelection();
  return selection !== null && !selection.isCollapsed && selection.containsNode(card, true);
}
