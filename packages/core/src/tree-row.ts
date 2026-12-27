export function treeRowIn(item: HTMLElement): HTMLElement {
  const value = item.getAttribute("data-value");
  const row = [...item.querySelectorAll<HTMLElement>("[data-value]")].find(
    (element) =>
      element.getAttribute("role") !== "treeitem" && element.getAttribute("data-value") === value,
  );
  return row ?? item;
}
