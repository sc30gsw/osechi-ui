import { kindOf } from "#/src/kind-of.ts";
import type { ConfiguratorInput, Element, PlainData, PropSpec, Value, Values } from "#/src/spec.ts";

export const contentProp = "children";

function isPlainData(value: unknown): value is PlainData {
  if (Array.isArray(value)) return value.every((item) => item === null || isValue(item));
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return (
    (prototype === Object.prototype || prototype === null) &&
    Object.values(value).every((item) => item === null || isValue(item))
  );
}

/** Whether the printer can write a value as a literal and the preview give it as one. */
export function isValue(value: unknown): value is Value {
  return (
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value)) ||
    isPlainData(value)
  );
}

const argControls = {
  string: { control: { type: "text" }, open: "text" },
  number: { control: { type: "number" }, open: "number" },
  boolean: { control: { type: "boolean" }, open: false },
} as const;

function isArgType(type: string): type is keyof typeof argControls {
  return Object.hasOwn(argControls, type);
}

/**
 * A spec for each literal arg the page starts with that no public prop declares, such as an
 * element's `aria-label` or text content, so its value has a control and reaches the preview and
 * the code like a prop's.
 */
export function argSpecsOf(input: ConfiguratorInput): PropSpec[] {
  const declared = new Set(input.props.map(({ name }) => name));
  return Object.entries(input.initial).flatMap(([name, value]): PropSpec[] => {
    const type = typeof value;
    if (declared.has(name) || !isArgType(type)) return [];
    if (name === contentProp && input.scene !== undefined) return [];
    return [
      {
        name,
        group: "Args",
        shared: false,
        type,
        description: "",
        required: false,
        literals: [],
        ...argControls[type],
      },
    ];
  });
}

/**
 * The element both the preview and the code are made from: every prop with a control whose value
 * is set and differs from its default, in the order the props are declared, then the args the
 * page started with that no prop declares, and the content as its children when it is text.
 */
export function elementOf(input: ConfiguratorInput, values: Values): Element {
  const props = [...input.props, ...argSpecsOf(input)].flatMap(
    (spec): (readonly [string, Value])[] => {
      if (spec.name === contentProp || kindOf(spec).kind === "fixed") return [];
      const value = values[spec.name];
      return isValue(value) && value !== spec.defaultValue ? [[spec.name, value]] : [];
    },
  );
  const content = input.scene === undefined ? values[contentProp] : undefined;
  return {
    name: input.name,
    props,
    ...(typeof content === "string" && content.length > 0 ? { children: content } : {}),
  };
}

export function propsOf(element: Element): Values {
  return {
    ...Object.fromEntries(element.props),
    ...(element.children === undefined ? {} : { [contentProp]: element.children }),
  };
}

export function sameValue(one: unknown, other: unknown): boolean {
  if (Object.is(one, other)) return true;
  if (typeof one !== "object" || one === null || typeof other !== "object" || other === null) {
    return false;
  }
  if (Array.isArray(one) || Array.isArray(other)) {
    return (
      Array.isArray(one) &&
      Array.isArray(other) &&
      one.length === other.length &&
      one.every((item, at) => sameValue(item, other[at]))
    );
  }
  const keys = Object.keys(one);
  if (keys.length !== Object.keys(other).length) return false;
  return keys.every(
    (key) =>
      Object.hasOwn(other, key) &&
      sameValue(
        (one as Readonly<Record<string, unknown>>)[key],
        (other as Readonly<Record<string, unknown>>)[key],
      ),
  );
}
