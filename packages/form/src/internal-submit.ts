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

const submitControls = "button, input";

const submitTypes: readonly unknown[] = ["submit", "image"] as const;

function clicksSubmit(target: EventTarget | null): boolean {
  const control = isElement(target) ? target.closest(submitControls) : null;
  return (
    control !== null &&
    submitTypes.includes(Reflect.get(control, "type")) &&
    isElement(Reflect.get(control, formName))
  );
}

export function wouldSubmit(event: Event | undefined): boolean {
  if (event === undefined || event.defaultPrevented) return false;
  return event.type === "submit" || (event.type === "click" && clicksSubmit(event.target));
}

export function submitNatively(root: Element | undefined): void {
  if (root?.localName !== formName) return;
  const prototype = Reflect.getPrototypeOf(root);
  const submit: unknown = prototype === null ? undefined : Reflect.get(prototype, "submit");
  if (typeof submit === "function") Reflect.apply(submit, root, []);
}
