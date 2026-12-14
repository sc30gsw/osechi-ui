import type { TestFilter } from "e2e";
import { join } from "node:path";
import { reachOf } from "#/scripts/apps-reached.ts";

export function affectedTests({ apps }: { readonly apps: readonly string[] }): TestFilter {
  return {
    name: "affected",
    filter(tests, { projectRoot, changes, configFile }) {
      if (configFile === undefined) {
        return {
          exclude: {},
          note: "the config is not a file of the repository, so every test runs",
        };
      }
      const { closureOf, firstReaching } = reachOf({ projectRoot, configFile, apps });
      const reaching = firstReaching(changes.files);
      if (reaching !== undefined) {
        return {
          exclude: {},
          note: `${reaching} reaches the app or the config, so every test runs`,
        };
      }

      const imported = new Map<string, ReadonlySet<string>>();
      const importedBy = (file: string): ReadonlySet<string> => {
        const known = imported.get(file);
        if (known !== undefined) return known;
        const closure = new Set(closureOf([join(projectRoot, file)]));
        imported.set(file, closure);
        return closure;
      };
      const exclude: Record<string, string> = {};
      for (const { id, file, setupFile } of tests) {
        const reads = setupFile === undefined ? [file] : [file, setupFile];
        const changed = reads.some((read) =>
          changes.files.some((path) => importedBy(read).has(path)),
        );
        if (!changed) {
          exclude[id] =
            `none of the ${changes.files.length} changed files is in the app or in what this test imports`;
        }
      }
      return { exclude };
    },
  };
}
