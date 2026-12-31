import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { App } from "e2e";
import { sectionFileName, sectionParameter } from "#/src/section-order.ts";

const wholePage = "/";
const sectionsAtOnce = 28;
const everySection = readdirSync(join(import.meta.dirname, "../../src/sections"))
  .filter((file) => file.endsWith("Section.tsx"))
  .map(sectionFileName);

export const wholePageInParts = Array.from(
  { length: Math.ceil(everySection.length / sectionsAtOnce) },
  (_, part) =>
    pathOfSections(everySection.slice(part * sectionsAtOnce, (part + 1) * sectionsAtOnce)),
);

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

export function pathOfSections(names: readonly string[]): string {
  return `${wholePage}?${new URLSearchParams(names.map((name) => [sectionParameter, name]))}`;
}

export function showsSections(names: readonly string[]): PagePath {
  return opens(pathOfSections(names));
}

export function opens(path: string): PagePath {
  return {
    pagePath: async ({ app: _app }, use) => {
      await use(path);
    },
  };
}

export function withParameter(path: string, name: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}${name}`;
}
