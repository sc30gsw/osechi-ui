const controls =
  'a[href], button, input, select, textarea, label, summary, audio, video, iframe, [contenteditable]:not([contenteditable="false"]), [tabindex], [role="button"], [role="link"], [role="slider"], [role="switch"], [role="tab"], [role^="menuitem"], [role="option"]';

export function isPressOfAControl(event: Event, card: Element): boolean {
  return event
    .composedPath()
    .slice(0, event.composedPath().indexOf(card))
    .some((node) => "matches" in node && (node as Element).matches(controls));
}

export function selectsText(card: Element): boolean {
  const selection = card.ownerDocument.getSelection();
  return selection !== null && !selection.isCollapsed && selection.containsNode(card, true);
}
