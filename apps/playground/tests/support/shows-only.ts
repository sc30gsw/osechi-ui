import type { App } from "e2e";
import { sectionFileName, sectionParameter } from "#/src/section-order.ts";

export const wholePage = "/";

type SectionFile = `${"../" | "../../"}src/sections/${string}Section.tsx`;
type PagePath = {
  pagePath: (app: { app: App }, use: (path: string) => Promise<void>) => Promise<void>;
};

export function showsOnly(...files: [SectionFile, ...SectionFile[]]): PagePath {
  const names = files.map((file) => [sectionParameter, sectionFileName(file)]);
  const path = `${wholePage}?${new URLSearchParams(names)}`;
  return {
    pagePath: async ({ app: _app }, use) => {
      await use(path);
    },
  };
}

export function withParameter(path: string, name: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}${name}`;
}
