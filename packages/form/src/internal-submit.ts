import { isElement } from "#/src/internal-input.ts";

const formName = "form";

const dataPathSelector = "[data-path]";

function formAround(target: EventTarget | null | undefined): Element | undefined {
  if (!isElement(target)) return undefined;
  if (target.localName === formName) return target;
  const owner: unknown = Reflect.get(target, formName);
  return isElement(owner) && owner.localName === formName ? owner : target;
}

export function formOf(event: Event | undefined): Element | undefined {
  return formAround(event?.currentTarget ?? event?.target);
}

function call(node: Element, method: string): void {
  const run: unknown = Reflect.get(node, method);
  if (typeof run === "function") Reflect.apply(run, node, []);
}

export function focusFirstOf(root: Element | undefined, dataPaths: ReadonlySet<string>): void {
  if (root === undefined || dataPaths.size === 0) return;
  const first = Array.from(root.querySelectorAll(dataPathSelector)).find((node) =>
    dataPaths.has(node.getAttribute("data-path") ?? ""),
  );
  if (first !== undefined) call(first, "focus");
}

export function submitNatively(root: Element | undefined): void {
  if (root?.localName === formName) call(root, "submit");
}
