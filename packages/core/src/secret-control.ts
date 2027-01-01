const secretPurpose = /\b(?:password|(?:current|new)-password|one-time-code|cc-[a-z-]+)\b/i;

const onceSecret = new WeakSet<Element>();

export function isSecretControl(control: Element): boolean {
  const purpose = `${control.getAttribute("type")} ${control.getAttribute("autocomplete")}`;
  if (secretPurpose.test(purpose) || control.closest("[data-agent-secret]")) {
    onceSecret.add(control);
  }
  return onceSecret.has(control);
}
