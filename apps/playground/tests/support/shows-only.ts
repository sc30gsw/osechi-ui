import type { App } from "e2e";
import { sectionFileName, sectionParameter } from "#/src/section-order.ts";

export const wholePage = "/";

type SectionFile = `${"../" | "../../"}src/sections/${string}Section.tsx`;
type PagePath = {
  pagePath: (app: { app: App }, use: (path: string) => Promise<void>) => Promise<void>;
};

export function showsOnly(...files: [SectionFile, ...SectionFile[]]): PagePath {
  return showsSections(files.map(sectionFileName));
}

export function urlOfSections(url: string, ...files: [SectionFile, ...SectionFile[]]): string {
  return new URL(pathOfSections(files.map(sectionFileName)), url).href;
}

function pathOfSections(names: readonly string[]): string {
  return `${wholePage}?${new URLSearchParams(names.map((name) => [sectionParameter, name]))}`;
}

export function showsSections(names: readonly string[]): PagePath {
  const path = pathOfSections(names);
  return {
    pagePath: async ({ app: _app }, use) => {
      await use(path);
    },
  };
}

export function withParameter(path: string, name: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}${name}`;
}
