import type { TestFilter } from "e2e";
import { join } from "node:path";
import { reachOf } from "#/scripts/apps-reached.ts";
import { sectionReachOf } from "#/scripts/section-reach.ts";

type Page = { readonly app: string; readonly sections: string };

const configOutsideNote = "the config is not a file of the repository, so every test runs";

function unreached(files: readonly string[]): string {
  return `none of the ${files.length} changed files is in the app or in what this test imports`;
}

export function affectedTests({ apps }: { readonly apps: readonly string[] }): TestFilter {
  return {
    name: "affected",
    filter(tests, { projectRoot, changes, configFile }) {
      if (configFile === undefined) {
        return { exclude: {}, note: configOutsideNote };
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
          exclude[id] = unreached(changes.files);
        }
      }
      return { exclude };
    },
  };
}

export function affectedSectionTests({ app, sections }: Page): TestFilter {
  return {
    name: "affected",
    filter(tests, { projectRoot, changes, configFile }) {
      if (configFile === undefined) return { exclude: {}, note: configOutsideNote };
      const reachedBy = sectionReachOf({
        projectRoot,
        configFile,
        app,
        sections,
        base: changes.base,
      });
      const exclude: Record<string, string> = {};
      let reaching: string | undefined;
      for (const { id, file, setupFile } of tests) {
        const reached =
          reachedBy(file, changes.files) ??
          (setupFile === undefined ? undefined : reachedBy(setupFile, changes.files));
        if (reached === undefined) exclude[id] = unreached(changes.files);
        else reaching ??= reached;
      }
      return Object.keys(exclude).length > 0 || reaching === undefined
        ? { exclude }
        : { exclude, note: `${reaching} reaches the first test` };
    },
  };
}
