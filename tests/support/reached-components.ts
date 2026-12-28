const unreachedVariable = "OSECHI_UNREACHED_COMPONENTS" satisfies keyof ImportMetaEnv;

const given =
  (import.meta.env as ImportMetaEnv | undefined)?.[unreachedVariable] ??
  process.env[unreachedVariable] ??
  "";
const unreached: ReadonlySet<string> = new Set(given.split(" ").filter(Boolean));

export function isReached(component: string): boolean {
  return !unreached.has(component);
}
