import type { BrowserCallback } from "#/src/internal-actions.ts";
import { isElement } from "#/src/internal-input.ts";

const formName = "form";

const dataPathSelector = "[data-path]";

function formAround(target: EventTarget | null | undefined): Element | undefined {
  if (!isElement(target)) return undefined;
  if (target.localName === formName) return target;
  const owner: unknown = Reflect.get(target, formName);
  return isElement(owner) ? owner : target;
}

export function formOf(event: Event | undefined): Element | undefined {
  return formAround(event?.currentTarget ?? event?.target);
}

export function focusFirstOf(root: Element | undefined, dataPaths: ReadonlySet<string>): void {
  Array.from(root?.querySelectorAll<HTMLElement>(dataPathSelector) ?? [])
    .find((node) => dataPaths.has(node.getAttribute("data-path") ?? ""))
    ?.focus();
}

const submitControls = "button, input";

const submitTypes: readonly unknown[] = ["submit", "image"] as const;

function isSubmitControl(node: unknown): node is HTMLElement {
  return isElement(node) && submitTypes.includes(Reflect.get(node, "type"));
}

function clickedControl(event: Event): Element | null {
  return isElement(event.target) ? event.target.closest(submitControls) : null;
}

export function wouldSubmit(event: Event | undefined): boolean {
  if (event === undefined || event.defaultPrevented) return false;
  if (event.type === "submit") return true;
  const control = clickedControl(event);
  return (
    event.type === "click" && isSubmitControl(control) && isElement(Reflect.get(control, formName))
  );
}

export function submitterOf(event: Event | undefined): unknown {
  return event?.type === "submit"
    ? Reflect.get(event, "submitter")
    : event && clickedControl(event);
}

function isForm(node: Element | undefined): node is HTMLFormElement {
  return node?.localName === formName;
}

const submitNatively: BrowserCallback<[root: Element | undefined, submitter: unknown], void> = (
  root,
  submitter,
) => {
  if (!isForm(root)) return;
  const { prototype } = HTMLFormElement;
  if (typeof prototype.requestSubmit !== "function") {
    prototype.submit.call(root);
    return;
  }
  const canSubmit = isSubmitControl(submitter) && Reflect.get(submitter, formName) === root;
  prototype.requestSubmit.call(root, canSubmit ? submitter : null);
};

export function createResumes() {
  const waiting: { timer?: ReturnType<typeof setTimeout> } = {};
  const resuming = new Set<Element | undefined>();
  const drop = () => {
    if (waiting.timer !== undefined) clearTimeout(waiting.timer);
  };
  const resume = (root: Element | undefined, submitter: unknown) => {
    resuming.add(root);
    try {
      submitNatively(root, submitter);
    } finally {
      resuming.delete(root);
    }
  };
  return {
    skips: (root: Element | undefined) => resuming.delete(root),
    later: (root: Element | undefined, submitter: unknown, current: () => boolean) => {
      drop();
      waiting.timer = setTimeout(() => {
        if (current()) resume(root, submitter);
      }, 0);
    },
    drop,
  };
}
