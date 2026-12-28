export function writeAttribute(
  element: Element,
  name: string,
  value: string | null | undefined,
): void {
  if (value === null || value === undefined) element.removeAttribute(name);
  else element.setAttribute(name, value);
}
