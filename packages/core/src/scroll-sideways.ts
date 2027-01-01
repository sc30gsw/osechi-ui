export function scrollSideways(list: HTMLElement, column: HTMLElement) {
  const room = list.getBoundingClientRect();
  const { left, right, width } = column.getBoundingClientRect();
  const toTheLeft = left - room.left;
  const toTheRight = right - room.right;
  const toItsStart = getComputedStyle(list).direction === "rtl" ? toTheRight : toTheLeft;
  const away = width > room.width ? toItsStart : Math.max(0, toTheRight) + Math.min(0, toTheLeft);
  const drawnScale = room.width / list.offsetWidth;
  if (away !== 0) list.scrollLeft += away / drawnScale;
}
