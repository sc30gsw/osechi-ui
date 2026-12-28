import type { Component } from "solid-js";

type Section = Component & { readonly pageOrder?: unknown };

export type SectionModule = Readonly<Record<string, Section>>;

const sectionName = /([^/]+Section)\.tsx$/;

export function placeOnPage(section: Component<Record<string, never>>, order: number): void {
  Object.assign(section, { pageOrder: order });
}

export const sectionParameter = "section";

export function sectionFileName(path: string): string {
  const name = sectionName.exec(path)?.[1];
  if (name === undefined) throw new Error(`${path}: name the section file <Name>Section.tsx.`);
  return name;
}

export function sectionsNamed(
  modules: Readonly<Record<string, SectionModule>>,
  names: readonly string[],
): Readonly<Record<string, SectionModule>> {
  if (names.length === 0) return modules;
  const paths = new Map(Object.keys(modules).map((path) => [sectionFileName(path), path]));
  return Object.fromEntries(
    names.map((name) => {
      const path = paths.get(name);
      if (path === undefined)
        throw new Error(`${name}: apps/playground/src/sections holds no ${name}.tsx.`);
      return [path, modules[path]];
    }),
  );
}

export function inPageOrder(modules: Readonly<Record<string, SectionModule>>): Component[] {
  return Object.entries(modules)
    .map(([path, module]) => {
      const name = sectionFileName(path);
      const section = module[name];
      if (typeof section !== "function")
        throw new Error(`${path}: export the section's component as ${name}.`);
      const { pageOrder } = section;
      if (typeof pageOrder !== "number" || !Number.isFinite(pageOrder))
        throw new Error(
          `${path}: call placeOnPage(${name}, <number>) after ${name}, with a finite number, the section's place on the page. Sections render in ascending order, a tie in file name order.`,
        );
      return { path, pageOrder, section };
    })
    .sort((one, other) => one.pageOrder - other.pageOrder || (one.path < other.path ? -1 : 1))
    .map(({ section }) => section);
}
