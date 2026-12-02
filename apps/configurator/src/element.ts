import { kindOf } from "#/src/kind-of.ts";
import type { ConfiguratorInput, Element, PlainData, Value, Values } from "#/src/spec.ts";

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

/**
 * The element both the preview and the code are made from: every prop with a control whose value
 * is set and differs from its default, in the order the props are declared, and the content as
 * its children when it is text.
 */
export function elementOf(input: ConfiguratorInput, values: Values): Element {
  const props = input.props.flatMap((spec): (readonly [string, Value])[] => {
    if (spec.name === contentProp || kindOf(spec).kind === "fixed") return [];
    const value = values[spec.name];
    return isValue(value) && value !== spec.defaultValue ? [[spec.name, value]] : [];
  });
  const content = input.scene === undefined ? values[contentProp] : undefined;
  return {
    name: input.name,
    props,
    ...(typeof content === "string" && content.length > 0 ? { children: content } : {}),
  };
}

/** The props the preview gives the component, the same the code prints. */
export function propsOf(element: Element): Values {
  return {
    ...Object.fromEntries(element.props),
    ...(element.children === undefined ? {} : { [contentProp]: element.children }),
  };
}
