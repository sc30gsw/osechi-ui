import type { ComponentName, Rendered } from "#/spec/format.ts";

function readThrough(shown: unknown): unknown {
  if (typeof shown === "function") return readThrough(shown());
  if (Array.isArray(shown)) return shown.map(readThrough);
  return shown;
}

export function refusedChildren(
  { exports, inside }: Pick<Rendered, "exports" | "inside">,
  root: ComponentName,
  member: ComponentName,
): readonly string[] {
  const pair = () => ["a", "b"].map((text) => Object.assign(document.createElement("b"), { text }));
  return ["text", 7, pair(), null].map((children) => {
    try {
      return inside(() => {
        const shown = Reflect.apply(Object(exports[root]), undefined, [
          {
            get children() {
              return Reflect.apply(Object(exports[member]), undefined, [{ children }]);
            },
          },
        ]);
        return String(readThrough(shown));
      });
    } catch (error) {
      return String(error);
    }
  });
}
