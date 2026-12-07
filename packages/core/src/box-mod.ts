type ModValue = string | number | boolean | null | undefined;

export type BoxMod = string | Readonly<Record<string, ModValue>> | readonly BoxMod[];

type DataAttribute = `data-${string}`;

type ModAttributes = Readonly<Record<DataAttribute, string | number | true>>;

const dataPrefix = "data-";

function dataAttribute(key: string): DataAttribute {
  const bare = key.startsWith(dataPrefix) ? key.slice(dataPrefix.length) : key;
  return `${dataPrefix}${bare.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}`;
}

function isList(mod: BoxMod): mod is readonly BoxMod[] {
  return Array.isArray(mod);
}

function isWritten(value: ModValue): value is string | number | true {
  return value !== undefined && value !== null && value !== false && value !== "";
}

export function modAttributes(mod: BoxMod | undefined): ModAttributes {
  if (mod === undefined || mod === "") return {};
  if (typeof mod === "string") return { [dataAttribute(mod)]: true };
  if (isList(mod)) return Object.assign({}, ...mod.map(modAttributes));
  return Object.fromEntries(
    Object.entries(mod).flatMap(([key, value]) =>
      isWritten(value) ? [[dataAttribute(key), value]] : [],
    ),
  );
}

const lengthUnits = [
  "%",
  "px",
  "em",
  "rem",
  "ex",
  "ch",
  "lh",
  "rlh",
  "vw",
  "vh",
  "vmin",
  "vmax",
  "vb",
  "vi",
  "svw",
  "svh",
  "lvw",
  "lvh",
  "dvw",
  "dvh",
  "cm",
  "mm",
  "in",
  "pt",
  "pc",
  "q",
  "cqw",
  "cqh",
  "cqi",
  "cqb",
  "cqmin",
  "cqmax",
];

const numberOrLength = new RegExp(`^[+-]?(\\d*\\.)?\\d+(${lengthUnits.join("|")})?$`);

function isNumberLike(size: string | number): boolean {
  if (typeof size === "number") return true;
  if (size.startsWith("calc(") || size.startsWith("var(")) return true;
  const values = size.trim().split(/\s+/);
  return values.length > 1 || values.every((value) => numberOrLength.test(value));
}

export function boxAttributes({
  mod,
  variant,
  size,
}: {
  readonly mod?: BoxMod;
  readonly variant?: string;
  readonly size?: string | number;
}): ModAttributes {
  return modAttributes([
    { variant, size: size === undefined || isNumberLike(size) ? undefined : size },
    mod ?? [],
  ]);
}
