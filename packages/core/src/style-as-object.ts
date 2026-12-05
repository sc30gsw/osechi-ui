import type { JSX } from "@solidjs/web";

export function styleAsObject(
  style: JSX.CSSProperties | string | undefined,
): JSX.CSSProperties | string | undefined {
  if (typeof document === "undefined") return style;
  if (style === undefined) return {};
  if (typeof style !== "string") return style;
  const parsed = document.createElement("span").style;
  parsed.cssText = style;
  return Object.fromEntries(
    Array.from(parsed, (property) => [property, parsed.getPropertyValue(property)]),
  );
}
