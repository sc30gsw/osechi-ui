export type PointOnPage = { readonly x: number; readonly y: number };

function pointIn(
  place: Pick<MouseEvent, "clientX" | "clientY"> | undefined,
): PointOnPage | undefined {
  return place && { x: place.clientX, y: place.clientY };
}

export function pointOf(event: MouseEvent | TouchEvent): PointOnPage | undefined {
  return pointIn("touches" in event ? (event.touches[0] ?? event.changedTouches[0]) : event);
}
