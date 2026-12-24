type Edge = "top" | "right" | "bottom" | "left";

export function edgesReached(section: Element): Edge[] {
  const card = section.parentElement;
  if (card === null) throw new Error("The section has no parent.");
  const outside = card.getBoundingClientRect();
  const inside = section.getBoundingClientRect();
  const border = Number.parseFloat(getComputedStyle(card).borderTopWidth);
  return (["top", "right", "bottom", "left"] as const).filter(
    (edge) => Math.abs(Math.abs(inside[edge] - outside[edge]) - border) < 0.5,
  );
}
