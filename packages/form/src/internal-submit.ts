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

function submitControlOf(node: unknown, root: Element | undefined): Element | undefined {
  return isElement(node) &&
    submitTypes.includes(Reflect.get(node, "type")) &&
    (root === undefined
      ? isElement(Reflect.get(node, formName))
      : Reflect.get(node, formName) === root)
    ? node
    : undefined;
}

function clickedControl(event: Event): Element | null {
  return isElement(event.target) ? event.target.closest(submitControls) : null;
}

export function wouldSubmit(event: Event | undefined): boolean {
  if (event === undefined || event.defaultPrevented) return false;
  return (
    event.type === "submit" ||
    (event.type === "click" && submitControlOf(clickedControl(event), undefined) !== undefined)
  );
}

export function submitterOf(
  event: Event | undefined,
  root: Element | undefined,
): Element | undefined {
  if (event === undefined || root === undefined) return undefined;
  const control = event.type === "submit" ? Reflect.get(event, "submitter") : clickedControl(event);
  return submitControlOf(control, root);
}

function fromPrototype(node: Element, method: string): unknown {
  const prototype = Reflect.getPrototypeOf(node);
  return prototype === null ? undefined : Reflect.get(prototype, method);
}

function submitNatively(root: Element | undefined, submitter: Element | undefined): void {
  if (root?.localName !== formName) return;
  const requestSubmit = fromPrototype(root, "requestSubmit");
  if (typeof requestSubmit === "function") {
    const control = submitControlOf(submitter, root);
    Reflect.apply(requestSubmit, root, control === undefined ? [] : [control]);
    return;
  }
  const submit = fromPrototype(root, "submit");
  if (typeof submit === "function") Reflect.apply(submit, root, []);
}

export function createResumes() {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const resuming = new Set<Element>();
  const resume = (root: Element, submitter: Element | undefined) => {
    resuming.add(root);
    try {
      submitNatively(root, submitter);
    } finally {
      resuming.delete(root);
    }
  };
  return {
    skips: (root: Element | undefined) => root !== undefined && resuming.delete(root),
    later: (root: Element | undefined, submitter: Element | undefined, current: () => boolean) => {
      if (root === undefined) return;
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (current()) resume(root, submitter);
      }, 0);
      timers.add(timer);
    },
    drop: () => {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    },
  };
}
