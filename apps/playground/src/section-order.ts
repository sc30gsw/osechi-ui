import type { Component } from "solid-js";

type Section = Component & { readonly pageOrder?: unknown };

export type SectionModule = Readonly<Record<string, Section>>;

const sectionName = /([^/]+Section)\.tsx$/;

export function inPageOrder(modules: Readonly<Record<string, SectionModule>>): Component[] {
  return Object.entries(modules)
    .map(([path, module]) => {
      const name = sectionName.exec(path)?.[1] ?? path;
      const section = module[name];
      if (typeof section !== "function")
        throw new Error(`${path}: export the section's component as ${name}.`);
      const { pageOrder } = section;
      if (typeof pageOrder !== "number" || !Number.isFinite(pageOrder))
        throw new Error(
          `${path}: set ${name}.pageOrder = <number>, the section's place on the page. Sections render in ascending pageOrder, a tie in file name order.`,
        );
      return { path, pageOrder, section };
    })
    .sort((one, other) => one.pageOrder - other.pageOrder || (one.path < other.path ? -1 : 1))
    .map(({ section }) => section);
}
