type Edge = "top" | "right" | "bottom" | "left";

export function edgesReached(section: Element): Edge[] {
  const card = section.parentElement;
  if (card === null) throw new Error("The section has no parent.");
  const outside = card.getBoundingClientRect();
  const inside = section.getBoundingClientRect();
  const border = Number.parseFloat(getComputedStyle(card).borderTopWidth);
  const inward = {
    top: inside.top - outside.top,
    right: outside.right - inside.right,
    bottom: outside.bottom - inside.bottom,
    left: inside.left - outside.left,
  } satisfies Record<Edge, number>;
  return (["top", "right", "bottom", "left"] as const).filter(
    (edge) => Math.abs(inward[edge] - border) < 0.5,
  );
}
