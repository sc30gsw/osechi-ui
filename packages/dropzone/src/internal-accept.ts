import { typeNamedBy } from "#/src/internal-file-types.ts";
import type { AcceptedFiles } from "#/src/types.ts";

type AcceptedType = { readonly type: string; readonly extensions: readonly string[] };

type PickerType = { description: string; accept: Record<string, string[]> };

function isWildcard(type: string): boolean {
  return type.endsWith("/*");
}

function isMimeType(value: string): boolean {
  return /^\w+\/\*$/.test(value) || /\w+\/[-+.\w]+/.test(value);
}

function isExtension(value: string): boolean {
  return /^.*\.\w+$/.test(value);
}

function textsIn(given: unknown): string[] {
  return [given].flat().filter((text) => typeof text === "string");
}

function acceptedTypes(accept: AcceptedFiles): AcceptedType[] {
  return Array.isArray(accept)
    ? textsIn(accept).map((type) => ({ type, extensions: [] }))
    : Object.entries(accept).map(([type, extensions]) => ({
        type,
        extensions: textsIn(extensions),
      }));
}

function listed(
  accept: AcceptedFiles | undefined,
  namesOf: (accepted: AcceptedType) => readonly string[],
): string | undefined {
  if (accept === undefined) return undefined;
  const names = acceptedTypes(accept)
    .flatMap(namesOf)
    .filter((name) => isMimeType(name) || isExtension(name));
  return names.length === 0 ? undefined : names.join(",");
}

export function acceptOfDrag(accept: AcceptedFiles | undefined): string | undefined {
  if (accept === undefined) return undefined;
  const alone = acceptedTypes(accept)
    .map(({ type }) => type)
    .filter((type) => type.startsWith("."));
  const named = alone.flatMap((extension) => typeNamedBy(extension) ?? []);
  if (named.length < alone.length) return undefined;
  const given = listed(accept, ({ type, extensions }) => [type, ...extensions]);
  return named.length === 0 ? given : [given, ...named].join(",");
}

export function acceptOfDrop(accept: AcceptedFiles | undefined): string | undefined {
  return listed(accept, ({ type, extensions }) =>
    isWildcard(type) && extensions.some(isExtension) ? extensions : [type, ...extensions],
  );
}

export function pickerTypes(accept: AcceptedFiles | undefined): PickerType[] | undefined {
  if (accept === undefined) return undefined;
  const valid = acceptedTypes(accept).filter(
    ({ type, extensions }) => isMimeType(type) && extensions.every(isExtension),
  );
  if (valid.length === 0) return undefined;
  const extensions = [...new Set(valid.flatMap((accepted) => accepted.extensions))];
  const described = extensions.length > 0 ? extensions : valid.map(({ type }) => type);
  return [
    {
      description: described.join(", "),
      accept: Object.fromEntries(
        valid.map((accepted) => [accepted.type, [...accepted.extensions]]),
      ),
    },
  ];
}

export function isAccepted(
  file: { readonly name?: string; readonly type: string },
  accept: string | undefined,
): boolean {
  if (accept === undefined) return true;
  const name = (file.name ?? "").toLowerCase();
  const type = file.type.toLowerCase();
  return accept.split(",").some((entry) => {
    const accepted = entry.trim().toLowerCase();
    if (accepted.startsWith(".")) return name.endsWith(accepted);
    if (isWildcard(accepted)) return type.split("/")[0] === accepted.split("/")[0];
    return type === accepted;
  });
}
