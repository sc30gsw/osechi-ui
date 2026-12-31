import { deep, snapshot } from "solid-js";
import { focusFieldOf } from "#/src/internal-focus.ts";
import { type FormField, withFormField } from "#/src/internal-form-field.ts";
import { isContainer, isCopyable } from "#/src/internal-values.ts";
import { type GetInputPropsType } from "#/src/types.ts";

const elementNode = 1;

type RadioOption = { value: unknown };

function isEvent(value: unknown): value is Event {
  return (
    isContainer(value) &&
    typeof Reflect.get(value, "preventDefault") === "function" &&
    typeof Reflect.get(value, "eventPhase") === "number"
  );
}

export function isElement(value: unknown): value is Element {
  return isContainer(value) && Reflect.get(value, "nodeType") === elementNode;
}

function selectedValues(control: Element): string[] {
  return Array.from(control.querySelectorAll("option")).flatMap((option) =>
    option.selected ? [option.value] : [],
  );
}

const controlNames: readonly string[] = ["input", "textarea", "select"] as const;

function isMultipleSelect(control: Element): boolean {
  return Reflect.get(control, "type") === "select-multiple";
}

function valueOfControl(control: Element, option: RadioOption | undefined): unknown {
  const type = Reflect.get(control, "type");
  if (type === "checkbox") return Reflect.get(control, "checked");
  if (type === "radio" && option) return option.value;
  if (isMultipleSelect(control)) return selectedValues(control);
  return Reflect.get(control, "value");
}

function controlOf(event: Event): EventTarget | null {
  return event.currentTarget ?? event.target;
}

function changedValue(next: unknown, option?: RadioOption): { value: unknown } | undefined {
  if (!isEvent(next)) return { value: next };
  const control = controlOf(next);
  if (!isElement(control) || !controlNames.includes(control.localName)) return undefined;
  if (next.type === "input" && isMultipleSelect(control)) return undefined;
  return { value: valueOfControl(control, option) };
}

type Binding = {
  field: FormField;
  error: () => unknown;
  change: (value: unknown) => void;
  focus: () => void;
  blur: () => void;
};

type Bound = {
  type: GetInputPropsType;
  withError: boolean;
  withFocus: boolean;
  options: Readonly<Record<string, unknown>> | undefined;
};

type BoundProps = {
  onChange: (next: unknown) => void;
  onInput: (next: unknown) => void;
  [prop: string]: unknown;
};

export function plainOf(value: unknown): unknown {
  return isCopyable(value) ? snapshot(deep(value)) : value;
}

function getterOf(read: () => unknown): PropertyDescriptor {
  return { enumerable: true, configurable: true, get: read };
}

function fromInside(event: Event) {
  return event.target !== event.currentTarget;
}

export function boundInput(binding: Binding, bound: Bound) {
  const option =
    bound.type === "radio" && bound.options !== undefined && Object.hasOwn(bound.options, "value")
      ? { value: bound.options.value }
      : undefined;
  const onChange = withFormField((next: unknown) => {
    const changed = changedValue(next, option);
    if (changed) binding.change(changed.value);
  }, binding.field);
  const props: BoundProps = { onChange, onInput: onChange };
  if (bound.withError) Object.defineProperty(props, "error", getterOf(binding.error));
  if (bound.type === "radio") props.value = bound.options?.value;
  Object.defineProperty(
    props,
    bound.type === "input" ? "value" : "checked",
    getterOf(
      bound.type === "radio"
        ? () => binding.field.value() === bound.options?.value
        : binding.field.value,
    ),
  );
  if (bound.withFocus) {
    let heard: EventTarget | null | undefined;
    props.onFocus = binding.focus;
    props.onFocusIn = (event: Event) => {
      if (fromInside(event)) binding.focus();
    };
    props.onBlur = (event?: Event) => {
      heard = event?.target;
      binding.blur();
    };
    props.onFocusOut = (event: Event) => {
      if (fromInside(event) && event.target !== heard) binding.blur();
      heard = undefined;
    };
  }
  return props;
}

const following = 4;

function inDocumentOrder(left: Node, right: Node): number {
  return left.compareDocumentPosition(right) & following ? -1 : 1;
}

export function createInputNodes() {
  const nodes = new Map<string, WeakRef<HTMLElement>[]>();
  const elementsAt = (path: string) =>
    (nodes.get(path) ?? []).flatMap((bound) => bound.deref() ?? []);
  const connectedAt = (path: string) =>
    elementsAt(path)
      .filter((node) => node.isConnected)
      .toSorted(inDocumentOrder);
  return {
    bind: (path: string) => (node: HTMLElement) => {
      nodes.set(
        path,
        [...elementsAt(path), node].map((element) => new WeakRef(element)),
      );
    },
    first: (path: string) => connectedAt(path).at(0) ?? null,
    focus: (path: string, options?: FocusOptions) => {
      const bound = connectedAt(path);
      const first = bound.at(0);
      if (first !== undefined) focusFieldOf(first, bound, options);
    },
  };
}
