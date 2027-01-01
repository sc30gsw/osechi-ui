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

export function isPressOfAControl(event: Event, card: Element): boolean {
  return (pathInside(event, card) ?? []).some(
    (node) => "matches" in node && (node as Element).matches(controls),
  );
}

export function selectsText(card: Element): boolean {
  const selection = card.ownerDocument.getSelection();
  return selection !== null && !selection.isCollapsed && selection.containsNode(card, true);
}
