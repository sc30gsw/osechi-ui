import type { PrimitiveSpec } from "#/spec/format.ts";

const modules = import.meta.glob<{ readonly spec: PrimitiveSpec }>("./create*.ts", {
  eager: true,
});

export const primitiveSpecs: readonly (readonly [section: string, spec: PrimitiveSpec])[] =
  Object.entries(modules)
    .map(([path, mod]) => {
      const section = path.replace(/^\.\//, "").replace(/\.ts$/, "");
      return [section, mod.spec] as const;
    })
    .toSorted(([a], [b]) => a.localeCompare(b));
