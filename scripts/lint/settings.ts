import { join } from "node:path";
import type { UserConfig } from "vite-plus";
import { modulesIn } from "#/scripts/lint/modules-in.ts";
import { ownRuleNames } from "#/scripts/lint/own-rules.ts";

type Lint = NonNullable<UserConfig["lint"]>;

export type LintSettings = Pick<Lint, "rules" | "overrides">;

const settingsFolder = join(import.meta.dirname, "settings");

function rulesOf({ rules = {}, overrides = [] }: LintSettings): Set<string> {
  return new Set(
    [rules, ...overrides.map((override) => override.rules ?? {})].flatMap(Object.keys),
  );
}

export function mergedSettings(
  parts: Readonly<Record<string, LintSettings>>,
  ownRules: readonly string[],
): Required<LintSettings> {
  const setBy = new Map<string, string>();
  for (const [file, settings] of Object.entries(parts)) {
    for (const rule of rulesOf(settings)) {
      const other = setBy.get(rule);
      if (other !== undefined) {
        throw new Error(
          `${other} and ${file} both set ${rule}, and the later one would win. Set a rule in one file of scripts/lint/settings.`,
        );
      }
      setBy.set(rule, file);
    }
  }
  const unset = ownRules.filter((rule) => !setBy.has(`osechi/${rule}`));
  if (unset.length > 0) {
    throw new Error(
      `No file of scripts/lint/settings sets osechi/${unset.join(" or osechi/")}, so lint never runs it. Add a file there that says where it holds.`,
    );
  }
  const all = Object.values(parts);
  return {
    rules: Object.assign({}, ...all.map(({ rules }) => rules)),
    overrides: all.flatMap(({ overrides = [] }) => overrides),
  };
}

export async function lintSettings(): Promise<Required<LintSettings>> {
  const parts: Record<string, LintSettings> = {};
  for (const file of modulesIn(settingsFolder)) {
    const { settings }: { settings?: LintSettings } = await import(join(settingsFolder, file));
    if (settings === undefined)
      throw new Error(`scripts/lint/settings/${file} exports no settings.`);
    parts[file] = settings;
  }
  return mergedSettings(parts, ownRuleNames());
}
