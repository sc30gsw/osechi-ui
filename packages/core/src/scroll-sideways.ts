export function scrollSideways(list: HTMLElement, column: HTMLElement) {
  const room = list.getBoundingClientRect();
  const { left, right } = column.getBoundingClientRect();
  const away = Math.max(0, right - room.right) + Math.min(0, left - room.left);
  const drawnScale = room.width / list.offsetWidth;
  if (away !== 0) list.scrollLeft += away / drawnScale;
}
