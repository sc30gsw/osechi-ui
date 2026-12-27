import "temporal-polyfill/global";
import { SpecError } from "#/packages/core/spec/format.ts";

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

export async function linkedStylesheet(href: string): Promise<void> {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  const loaded = new Promise<void>((resolve, reject) => {
    link.addEventListener("load", () => resolve());
    link.addEventListener("error", () =>
      reject(new SpecError(`${href}: the built stylesheet did not load.`)),
    );
  });
  document.head.append(link);
  try {
    await loaded;
  } catch (error) {
    link.remove();
    throw error;
  }
}

export async function linkLibraryStylesheets(): Promise<void> {
  for (const href of Object.values(libraryStylesheets)) await linkedStylesheet(href);
}
