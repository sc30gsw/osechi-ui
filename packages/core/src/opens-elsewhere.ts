export const link = "a[href]";

export function opensElsewhere(event: MouseEvent & { currentTarget: Element }): boolean {
  const pressed = event.currentTarget;
  if (!pressed.matches(link)) return false;
  const target = pressed.getAttribute("target");
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    pressed.hasAttribute("download") ||
    (target !== null && target !== "" && target !== "_self")
  );
}
