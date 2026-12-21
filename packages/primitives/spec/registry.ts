import type { PrimitiveSpec } from "#/spec/format.ts";

const modules = import.meta.glob<Readonly<Record<string, PrimitiveSpec>>>("./create*.ts", {
  eager: true,
});

export const primitiveSpecs: readonly (readonly [section: string, spec: PrimitiveSpec])[] =
  Object.entries(modules)
    .map(([path, mod]) => {
      const section = path.replace(/^\.\//, "").replace(/\.ts$/, "");
      const key = `${section}Spec`;
      const loaded = mod[key];
      if (loaded === undefined) {
        throw new Error(`packages/primitives/spec/${section}.ts must export ${key}`);
      }
      return [section, loaded] as const;
    })
    .toSorted(([a], [b]) => a.localeCompare(b));
