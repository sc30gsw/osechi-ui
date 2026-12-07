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
