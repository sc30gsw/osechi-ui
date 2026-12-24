export function refOf(component: string, part = "root"): (node: Element) => void {
  return (node) => {
    node.setAttribute("data-ref", component);
    node.setAttribute("data-ref-part", part);
  };
}
