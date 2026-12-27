const preferred = "[data-form-focus]";

const controls =
  'input:not([type="hidden"]), textarea, select, button, [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

function handsFocusOn({ shadowRoot }: HTMLElement): boolean {
  return (
    shadowRoot?.delegatesFocus === true &&
    Array.from(shadowRoot.querySelectorAll<HTMLElement>(controls)).some(takesFocus)
  );
}

function takesFocus(element: HTMLElement): boolean {
  return (
    (element.matches(`${controls}, [tabindex]`) || handsFocusOn(element)) &&
    !element.matches(":disabled") &&
    element.closest('[hidden], [inert], [aria-hidden="true"]') === null &&
    element.checkVisibility({ visibilityProperty: true })
  );
}

function focusTargetIn(node: HTMLElement): HTMLElement | undefined {
  const targets = [node, ...node.querySelectorAll<HTMLElement>(`${preferred}, ${controls}`)].filter(
    takesFocus,
  );
  return targets.find((element) => element.matches(preferred)) ?? targets.at(0);
}

function sharesChoice(node: HTMLElement, other: HTMLElement): boolean {
  return (
    [node, other].every((element) => element.matches('input[type="radio"]')) &&
    ["form", "name"].every((key) => Reflect.get(node, key) === Reflect.get(other, key))
  );
}

export function focusFieldOf(
  node: HTMLElement,
  bound: readonly HTMLElement[],
  options: FocusOptions | undefined,
): void {
  const target =
    focusTargetIn(node) ?? bound.find((other) => sharesChoice(node, other) && takesFocus(other));
  target?.focus(options);
}
