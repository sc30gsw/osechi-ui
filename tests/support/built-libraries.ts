export const libraryStylesheets: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("../../packages/*/dist/styles.css", {
      eager: true,
      query: "?url",
      import: "default",
    }),
  ).map(([path, url]) => [path.slice(0, -"styles.css".length), url]),
);

const entries = import.meta.glob<Readonly<Record<string, unknown>>>(
  "../../packages/*/dist/index.js",
);

export async function builtLibraries<Exports extends object>(): Promise<Exports> {
  const libraries = await Promise.all(
    Object.keys(libraryStylesheets).map((dist) => entries[`${dist}index.js`]()),
  );
  return Object.assign({}, ...libraries) as Exports;
}
