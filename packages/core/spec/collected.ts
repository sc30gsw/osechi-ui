declare global {
  interface ImportMeta {
    glob<Module>(
      pattern: string,
      options: { readonly eager: true },
    ): Readonly<Record<string, Module>>;
  }
}

type Modules<Table> = Readonly<Record<string, Readonly<Record<string, Table>>>>;

type Tables<Row> = readonly (readonly [file: string, table?: Readonly<Record<string, Row>>])[];

export function tablesIn<Table>(
  folder: string,
  suffix: string,
  modules: Modules<Table>,
): (readonly [file: string, table: Table])[] {
  return Object.entries(modules).map(([path, module]) => {
    const name = path.slice(path.lastIndexOf("/") + 1, -".ts".length);
    const file = `${folder}/${name}.ts`;
    const exported = `${name.charAt(0).toLowerCase()}${name.slice(1)}${suffix}`;
    const table = module[exported];
    if (table === undefined) {
      throw new Error(`${file}: export the table this module adds to ${folder} as ${exported}.`);
    }
    return [file, table] as const;
  });
}

export function merged<Row>(tables: Tables<Row>): Record<string, Row> {
  const rows: Record<string, Row> = {};
  const declaredIn = new Map<string, string>();
  for (const [file, table = {}] of tables) {
    for (const [key, row] of Object.entries(table)) {
      const earlier = declaredIn.get(key);
      if (earlier !== undefined) {
        throw new Error(`${file}: ${key} is declared in ${earlier} too. Keep it in one module.`);
      }
      declaredIn.set(key, file);
      rows[key] = row;
    }
  }
  return rows;
}
