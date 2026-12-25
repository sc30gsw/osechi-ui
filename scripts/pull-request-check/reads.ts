import { existsSync, globSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { everyRunReads, reachOf, workspaceAt } from "#/scripts/apps-reached.ts";
import { withoutTypeImports } from "#/scripts/import-closure.ts";
import { sectionReachOf } from "#/scripts/section-reach.ts";
import { fileNamedBy, posix } from "#/scripts/subpath.ts";
import type { Facts } from "#/scripts/pull-request-check/plan.ts";

type Target = { readonly file: string; readonly names: readonly string[] | "all" };

const statement = /\b(?:import|export)\s+([\w*{][^"';]*?)\s+from\s*["']([^"']+)["']/g;
const bareOrCalled =
  /(?:const\s+(\{[^}]*\})\s*=\s*\(?\s*await\s+)?\bimport\s*\(?\s*["']([^"']+)["']/g;
const reexport = /\bexport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
const namedFile = /["'`]([^"'`\s${}\\]+\.[A-Za-z][A-Za-z0-9]*)["'`]/g;
const everyBuild = /["'`][^"'`\s]*(?:packages\/\*\/dist\/|\/dist(?:["'`]|\/\$\{))/;
const builtModule = /^(packages\/[^/]+)\/dist\/(.+?)\.jsx?$/;
const librarySource = /^(packages\/[^/]+)\/src\//;
const libraryEntry = /^packages\/[^/]+\/src\/index\.ts$/;
const readable = new Set([".ts", ".tsx", ".mjs", ".js"]);
const notTests = new Set(["node_modules", "dist", "fixtures", ".git"]);
const testFiles = [
  "{tests,packages,apps}/**/*.test.{ts,tsx}",
  "apps/**/*.e2e.ts",
  "apps/storybook/src/**/*.stories.tsx",
];

function namesIn(clause: string): readonly string[] | "all" {
  return /^\{[^}]*\}$/.test(clause.trim())
    ? clause
        .replace(/[{}]/g, "")
        .split(",")
        .map(
          (each) =>
            each
              .trim()
              .replace(/^type\s+/, "")
              .split(/\s+as\s+|\s*:\s*/)[0] ?? "",
        )
        .filter(Boolean)
    : "all";
}

function memoized<T>(compute: (file: string) => T): (file: string) => T {
  const known = new Map<string, T>();
  return (file) => {
    const before = known.get(file);
    if (before !== undefined) return before;
    const value = compute(file);
    known.set(file, value);
    return value;
  };
}

function importGraphOf(root: string) {
  const library = new Set(globSync("packages/*/src/**/*.{ts,tsx}", { cwd: root }).map(posix));
  const packages = [...workspaceAt(root)].flatMap(([directory, { name }]) =>
    name === undefined ? [] : [{ name, directory: posix(directory) }],
  );
  const textOf = memoized((file) => {
    const path = join(root, file);
    return readable.has(extname(file)) && existsSync(path)
      ? withoutTypeImports(readFileSync(path, "utf8"))
      : "";
  });
  const sourceOf = (directory: string, module: string): string | undefined =>
    [".ts", ".tsx"].map((end) => `${directory}/src/${module}${end}`).find((it) => library.has(it));

  const fileOf = (importer: string, specifier: string): string | undefined => {
    const owner = packages.find(
      ({ name }) => specifier === name || specifier.startsWith(`${name}/`),
    );
    if (owner !== undefined) {
      const module =
        specifier
          .slice(owner.name.length + 1)
          .split("/")
          .at(-1) ?? "";
      return sourceOf(owner.directory, module) ?? sourceOf(owner.directory, "index");
    }
    const target = fileNamedBy(join(root, importer), specifier);
    if (target === undefined) return undefined;
    const file = posix(relative(root, target));
    const [, directory = "", module = ""] = builtModule.exec(file) ?? [];
    return sourceOf(directory, module) ?? file;
  };

  const modulesOf = memoized(
    (entry) =>
      new Map(
        [...textOf(entry).matchAll(reexport)].flatMap(([, clause = "", from = ""]) => {
          const module = fileOf(entry, from);
          return clause.split(",").flatMap((each) => {
            const name =
              each
                .trim()
                .replace(/^type\s+/, "")
                .split(/\s+as\s+/)
                .at(-1) ?? "";
            return name === "" || module === undefined ? [] : [[name, module] as const];
          });
        }),
      ),
  );

  const importsOf = (file: string): string[] => {
    const text = textOf(file);
    const targets = [...text.matchAll(statement), ...text.matchAll(bareOrCalled)].flatMap(
      ([, clause = "", specifier = ""]): Target[] => {
        const target = fileOf(file, specifier);
        return target === undefined ? [] : [{ file: target, names: namesIn(clause) }];
      },
    );
    return targets.flatMap(({ file: target, names }) => {
      if (names === "all" || !librarySource.test(target)) return [target];
      const modules = names.map((name) => modulesOf(target).get(name));
      return modules.every((module) => module !== undefined) ? modules : [target];
    });
  };

  const namedBy = (file: string): string[] =>
    [...textOf(file).matchAll(namedFile)].flatMap(([, name = ""]) =>
      [join(root, name), resolve(root, dirname(file), name)]
        .filter((path) => extname(path) !== ".css" && existsSync(path))
        .map((path) => posix(relative(root, path)))
        .filter((path) => !path.startsWith("..") && !path.includes("node_modules/")),
    );

  const readBy = memoized((file): readonly string[] => {
    const [, directory] = librarySource.exec(file) ?? [];
    if (directory !== undefined) return [...importsOf(file), `${directory}/build.mjs`];
    return [
      ...importsOf(file),
      ...namedBy(file),
      ...(everyBuild.test(textOf(file)) ? library : []),
    ];
  });

  return {
    closureOf(entry: string): ReadonlySet<string> {
      const reached = new Set([entry]);
      for (const file of reached) for (const next of readBy(file)) reached.add(next);
      return reached;
    },
    parts: [
      ...new Set(
        [...library]
          .filter((it) => libraryEntry.test(it))
          .flatMap((it) => [...modulesOf(it).values()]),
      ),
    ],
  };
}

function e2eReachedBy(root: string, base: string, changed: readonly string[], e2e: string[]) {
  const playground = sectionReachOf({
    projectRoot: root,
    configFile: "e2e.config.ts",
    app: "apps/playground",
    sections: "apps/playground/src/sections",
    base,
  });
  const everyPlaygroundTest = playground.reachingEveryTest(changed) !== undefined;
  const reachesApp = memoized((app) => {
    const configFile =
      app === "apps/storybook" ? "e2e.storybook.config.ts" : "e2e.stylex.config.ts";
    return (
      reachOf({ projectRoot: root, configFile, apps: [app] }).firstReaching(changed) !== undefined
    );
  });
  return e2e.filter((file) => {
    if (changed.includes(file)) return true;
    const app = file.split("/").slice(0, 2).join("/");
    if (app !== "apps/playground") return reachesApp(app);
    return everyPlaygroundTest || playground.reaches(file, changed);
  });
}

export function factsOf(root: string, base: string, changed: readonly string[]): Facts {
  const graph = importGraphOf(root);
  const files = globSync(testFiles, {
    cwd: root,
    exclude: (entry) => notTests.has(basename(entry)),
  }).map(posix);
  const e2e = files.filter((file) => file.endsWith(".e2e.ts"));
  const others = files.filter((file) => !file.endsWith(".e2e.ts"));
  return {
    changed,
    readByEveryTest: [...everyRunReads, "vite.config.ts"],
    vitest: new Map(others.map((file) => [file, graph.closureOf(file)])),
    e2e,
    e2eReached: changed.length === 0 ? [] : e2eReachedBy(root, base, changed, e2e),
    parts: new Map(graph.parts.map((part) => [part, graph.closureOf(part)])),
  };
}
