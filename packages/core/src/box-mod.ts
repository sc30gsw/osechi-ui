type ModValue = string | number | boolean | null | undefined;

export type BoxMod = string | Readonly<Record<string, ModValue>> | readonly BoxMod[];

type DataAttribute = `data-${string}`;

type Written = string | number | true;

type ModAttributes = Readonly<Record<DataAttribute, Written>>;

const dataPrefix = "data-";

const attributeName = /^[^\p{Cc}\p{Noncharacter_Code_Point} "'<>/=]+$/u;

export function isAttributeName(name: string): boolean {
  return attributeName.test(name);
}

function dataAttribute(key: string): DataAttribute | undefined {
  const bare = (key.startsWith(dataPrefix) ? key.slice(dataPrefix.length) : key)
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .toLowerCase();
  return isAttributeName(bare) ? `${dataPrefix}${bare}` : undefined;
}

export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isWritten(value: unknown): value is Written {
  return (typeof value === "string" && value !== "") || typeof value === "number" || value === true;
}

function entry(key: string, value: unknown): [DataAttribute, Written][] {
  const name = dataAttribute(key);
  return name !== undefined && isWritten(value) ? [[name, value]] : [];
}

export function modAttributes(mod: unknown): ModAttributes {
  if (typeof mod === "string") return Object.fromEntries(entry(mod, true));
  if (Array.isArray(mod)) return Object.assign({}, ...mod.map(modAttributes));
  if (!isRecord(mod)) return {};
  return Object.fromEntries(Object.entries(mod).flatMap(([key, value]) => entry(key, value)));
}

const numberOrLength =
  /^[+-]?(\d*\.)?\d+(%|px|em|rem|ex|ch|lh|rlh|vw|vh|vmin|vmax|vb|vi|svw|svh|lvw|lvh|dvw|dvh|cm|mm|in|pt|pc|q|cqw|cqh|cqi|cqb|cqmin|cqmax)?$/;

function readsAsANumber(size: string): boolean {
  if (size.startsWith("calc(") || size.startsWith("var(")) return true;
  if (size.includes(" ") && size.trim() !== "") return true;
  return size
    .trim()
    .split(/\s+/)
    .every((value) => numberOrLength.test(value));
}

export function sizeMod(size: unknown): BoxMod {
  return { size: typeof size === "string" && !readsAsANumber(size) ? size : undefined };
}

export function boxAttributes(
  { mod, variant, size }: Readonly<Record<string, unknown>>,
  componentMod: BoxMod,
): ModAttributes {
  const variantAttribute: ModAttributes =
    typeof variant === "string" ? { "data-variant": variant } : {};
  return { ...variantAttribute, ...modAttributes([sizeMod(size), componentMod, mod]) };
}
