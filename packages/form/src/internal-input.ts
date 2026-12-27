import { deep, snapshot } from "solid-js";
import { isCopyable } from "#/src/internal-values.ts";
import { type GetInputPropsType } from "#/src/types.ts";

const elementNode = 1;

type RadioOption = { value: unknown };

function isEvent(value: unknown): value is Event {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "preventDefault") === "function" &&
    typeof Reflect.get(value, "eventPhase") === "number"
  );
}

export function isElement(value: unknown): value is Element {
  return (
    typeof value === "object" && value !== null && Reflect.get(value, "nodeType") === elementNode
  );
}

function selectedValues(control: Element): string[] {
  return Array.from(control.querySelectorAll("option")).flatMap((option) =>
    option.selected ? [option.value] : [],
  );
}

const controlNames: readonly string[] = ["input", "textarea", "select"] as const;

function isMultipleSelect(control: Element): boolean {
  return control.localName === "select" && Reflect.get(control, "type") === "select-multiple";
}

function valueOfControl(control: Element, option: RadioOption | undefined): unknown {
  const type = Reflect.get(control, "type");
  if (control.localName === "input" && type === "checkbox") return Reflect.get(control, "checked");
  if (control.localName === "input" && type === "radio" && option) return option.value;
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
  value: () => unknown;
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

function plainOf(value: unknown): unknown {
  return isCopyable(value) ? snapshot(deep(value)) : value;
}

function getterOf(read: () => unknown): PropertyDescriptor {
  return { enumerable: true, configurable: true, get: read };
}

function heardOnceFrom(run: () => void) {
  let heard: EventTarget | null | undefined;
  return {
    own: (event?: Event) => {
      heard = event?.target;
      run();
    },
    inside: (event: Event) => {
      const isHeard = event.target === event.currentTarget || event.target === heard;
      heard = undefined;
      if (!isHeard) run();
    },
  };
}

export function boundInput(binding: Binding, bound: Bound) {
  const option =
    bound.type === "radio" && bound.options !== undefined && Object.hasOwn(bound.options, "value")
      ? { value: bound.options.value }
      : undefined;
  const onChange = (next: unknown) => {
    const changed = changedValue(next, option);
    if (changed) binding.change(changed.value);
  };
  const props: BoundProps = { onChange, onInput: onChange };
  if (bound.withError) Object.defineProperty(props, "error", getterOf(binding.error));
  if (bound.type === "radio") props.value = bound.options?.value;
  Object.defineProperty(
    props,
    bound.type === "input" ? "value" : "checked",
    getterOf(
      bound.type === "radio"
        ? () => binding.value() === bound.options?.value
        : () => plainOf(binding.value()),
    ),
  );
  if (bound.withFocus) {
    const focus = heardOnceFrom(binding.focus);
    const blur = heardOnceFrom(binding.blur);
    props.onFocus = focus.own;
    props.onFocusIn = focus.inside;
    props.onBlur = blur.own;
    props.onFocusOut = blur.inside;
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
  return {
    bind: (path: string) => (node: HTMLElement) => {
      nodes.set(
        path,
        [...elementsAt(path), node].map((element) => new WeakRef(element)),
      );
    },
    first: (path: string) =>
      elementsAt(path)
        .filter((node) => node.isConnected)
        .toSorted(inDocumentOrder)
        .at(0) ?? null,
  };
}
