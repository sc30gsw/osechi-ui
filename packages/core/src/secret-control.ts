import { createMutationObserverTarget } from "@osechi/primitives";

const secretPurpose = /\b(?:password|(?:current|new)-password|one-time-code|cc-[a-z-]+)\b/i;

const purposes = ["type", "autocomplete"];

const onceSecret = new WeakSet<Element>();

export function isSecretControl(control: Element): boolean {
  const purpose = purposes.map((name) => control.getAttribute(name)).join(" ");
  if (secretPurpose.test(purpose) || control.closest("[data-agent-secret]")) {
    onceSecret.add(control);
  }
  return onceSecret.has(control);
}

export function rememberSecretControls(): void {
  createMutationObserverTarget(
    (changes) => {
      for (const { oldValue, target } of changes) {
        if (secretPurpose.test(oldValue ?? "")) onceSecret.add(target as Element);
      }
    },
    { attributeFilter: purposes, attributeOldValue: true, subtree: true },
    () => document,
  );
}
