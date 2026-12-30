import type { TestFilter } from "e2e";
import { join } from "node:path";
import { reachOf } from "#/scripts/apps-reached.ts";
import { sectionReachOf, type TestReach } from "#/scripts/section-reach.ts";

type Run = {
  readonly projectRoot: string;
  readonly configFile: string;
  readonly base: string;
  readonly changed: readonly string[];
};

function affectedBy(reachIn: (run: Run) => TestReach): TestFilter {
  return {
    name: "affected",
    filter(tests, { projectRoot, changes, configFile }) {
      if (configFile === undefined) {
        return {
          exclude: {},
          note: "the config is not a file of the repository, so every test runs",
        };
      }
      const { reachingEveryTest, reaches } = reachIn({
        projectRoot,
        configFile,
        base: changes.base,
        changed: changes.files,
      });
      const reaching = reachingEveryTest(changes.files);
      if (reaching !== undefined) {
        return {
          exclude: {},
          note: `${reaching} reaches the app or the config, so every test runs`,
        };
      }
      const exclude: Record<string, string> = {};
      for (const { id, file, setupFile } of tests) {
        const own = setupFile === undefined ? [file] : [file, setupFile];
        if (!own.some((each) => reaches(each, changes.files))) {
          exclude[id] =
            `none of the ${changes.files.length} changed files is in the app or in what this test imports`;
        }
      }
      return { exclude };
    },
  };
}

export function affectedTests({ apps }: { readonly apps: readonly string[] }): TestFilter {
  return affectedBy(({ projectRoot, configFile, changed: files }) => {
    const { closureOf, firstReaching } = reachOf({ projectRoot, configFile, apps, changed: files });
    const imported = new Map<string, ReadonlySet<string>>();
    const importedBy = (file: string): ReadonlySet<string> => {
      const known = imported.get(file);
      if (known !== undefined) return known;
      const closure = new Set(closureOf([join(projectRoot, file)]));
      imported.set(file, closure);
      return closure;
    };
    return {
      reachingEveryTest: firstReaching,
      reaches: (file, changed) => changed.some((path) => importedBy(file).has(path)),
    };
  });
}

export function affectedSectionTests(page: {
  readonly app: string;
  readonly sections: string;
}): TestFilter {
  return affectedBy((run) => sectionReachOf({ ...run, ...page }));
}
