import { basename, join } from "node:path";
import type { Rule } from "vite-plus/lint/plugins";
import { modulesIn } from "#/scripts/lint/modules-in.ts";

const folder = join(import.meta.dirname, "rules");

export function ownRuleNames(): string[] {
  return modulesIn(folder).map((file) => basename(file, ".ts"));
}

export async function ownRules(): Promise<Record<string, Rule>> {
  const entries = ownRuleNames().map(async (name): Promise<[string, Rule]> => {
    const { rule }: { rule: Rule } = await import(join(folder, `${name}.ts`));
    return [name, rule];
  });
  return Object.fromEntries(await Promise.all(entries));
}
