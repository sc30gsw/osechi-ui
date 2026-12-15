const elementNode = 1;

function isEvent(value: unknown): value is Event {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "preventDefault") === "function" &&
    typeof Reflect.get(value, "eventPhase") === "number"
  );
}

function isElement(value: unknown): value is Element {
  return (
    typeof value === "object" && value !== null && Reflect.get(value, "nodeType") === elementNode
  );
}

function selectedValues(control: Element): string[] {
  return Array.from(control.querySelectorAll("option")).flatMap((option) =>
    option.selected ? [option.value] : [],
  );
}

function valueOfControl(control: Element): unknown {
  const type = Reflect.get(control, "type");
  if (control.localName === "input" && type === "checkbox") return Reflect.get(control, "checked");
  if (control.localName === "select" && type === "select-multiple") return selectedValues(control);
  return Reflect.get(control, "value");
}

function controlOf(event: Event): EventTarget | null {
  return event.currentTarget ?? event.target;
}

export function changedValue(next: unknown): unknown {
  if (!isEvent(next)) return next;
  const control = controlOf(next);
  return isElement(control) ? valueOfControl(control) : undefined;
}
