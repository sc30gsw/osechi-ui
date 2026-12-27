import { existsSync, globSync, readFileSync } from "node:fs";
import {
  basename,
  dirname,
  extname,
  join,
  matchesGlob,
  posix as posixPath,
  relative,
  resolve,
} from "node:path";
import { storySpec } from "#/scripts/fails-first.ts";
import { everyRunReads, reachOf, workspaceAt } from "#/scripts/apps-reached.ts";
import { globsIn, importClosure, withoutTypeImports } from "#/scripts/import-closure.ts";
import { opensThePage, runsThePlayground, sectionReachOf } from "#/scripts/section-reach.ts";
import { gitRun } from "#/scripts/git.ts";
import { fileNamedBy, posix } from "#/scripts/subpath.ts";
import type { Facts } from "#/scripts/pull-request-check/plan.ts";

type Target = { readonly file: string; readonly names: readonly string[] | "all" };

const statement = /\b(?:import|export)\s+([\w*{][^"';]*?)\s+from\s*["']([^"']+)["']/g;
const typesOfAWholeModule = /^import\s+type\s+\*[^;]*;/gm;
const bareOrCalled =
  /(?:const\s+(\{[^}]*\})\s*=\s*\(?\s*await\s+)?\bimport\s*\(?\s*["']([^"']+)["']/g;
const reexport = /\bexport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
const everyBuild = /["'`][^"'`\s]*(?:packages\/\*\/dist\/|\/dist(?:["'`]|\/\$\{))/;
const everySheet = /["'`]\.\/styles\.css["'`]\]/;
const listsFiles = /\b(?:readdirSync|globSync)\(/;
const sourceFolder = /["'`](?:packages\/[^"'`\s]*\/)?src["'`/]/;
const listedFiles = /["'`]((?:apps|packages)\/[^"'`\s]*\*[^"'`\s]*)["'`]/g;
const builtModule = /^(packages\/[^/]+)\/dist\/(.+?)\.jsx?$/;
const librarySource = /^(packages\/[^/]+)\/src\//;
const storyFile = /^apps\/storybook\/src\/(\w+)\.stories\.tsx$/;
const scenes = "apps/configurator/scenes";
const libraryEntry = /^packages\/[^/]+\/src\/index\.ts$/;
const namedFile = /["'`]([^"'`\s${}\\]+\.[A-Za-z][A-Za-z0-9]*)["'`]/g;
const folderBeside = /\bjoin\(import\.meta\.dirname,\s*["']([^"']+)["']\)/g;
const setupLists = /\b(?:globalSetup|setupFiles):\s*\[([^\]]*)\]/g;
const sharedSetups = "tests/support/project-setups.ts";
const readable = new Set([".ts", ".tsx", ".mjs", ".js"]);
const notTests = new Set(["node_modules", "dist", "fixtures", ".git"]);
const testFiles = [
  "{tests,packages,apps}/**/*.test.{ts,tsx}",
  "apps/**/*.e2e.ts",
  "apps/storybook/src/**/*.stories.tsx",
];

function namesIn(clause: string): readonly string[] | "all" {
  const named = clause.trim().replace(/^type\s+(?=\{)/, "");
  return /^\{[^}]*\}$/.test(named)
    ? named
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

type Reexports = {
  readonly sources: ReadonlyMap<string, { readonly local: string; readonly specifier: string }>;
  readonly rest: string;
};

function reexportsIn(text: string): Reexports {
  const sources = [...text.matchAll(reexport)].flatMap(([, clause = "", specifier = ""]) =>
    clause.split(",").flatMap((each) => {
      const [local = "", name = local] = each
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/);
      return name === "" ? [] : [[name, { local, specifier }] as const];
    }),
  );
  return {
    sources: new Map(sources),
    rest: text
      .replace(reexport, "")
      .replace(/[\s;]+/g, " ")
      .trim(),
  };
}

function takesFromElsewhere(before: Reexports, now: Reexports, names: readonly string[]): boolean {
  const sourceIn = ({ sources }: Reexports, name: string) => {
    const { local, specifier } = sources.get(name) ?? {};
    return `${local} from ${specifier}`;
  };
  return (
    before.rest !== now.rest || names.some((name) => sourceIn(before, name) !== sourceIn(now, name))
  );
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

function filesNamedIn(text: string, file: string, root: string): string[] {
  return [...text.matchAll(namedFile)].flatMap(([, name = ""]) => {
    const target = [join(root, name), resolve(dirname(file), name)].find((it) => existsSync(it));
    if (target === undefined) return [];
    const folder = dirname(target);
    return extname(target) === ".tla"
      ? globSync("*.{tla,cfg}", { cwd: folder }).map((beside) => join(folder, beside))
      : [target];
  });
}

function filesListedIn(text: string, root: string): string[] {
  if (!listsFiles.test(text)) return [];
  const patterns = [...text.matchAll(listedFiles)].flatMap(([, pattern = ""]) => pattern);
  return globSync(patterns, { cwd: root, exclude: (entry) => notTests.has(basename(entry)) }).map(
    posix,
  );
}

function listsEverySource(text: string): boolean {
  return everySheet.test(text) || (listsFiles.test(text) && sourceFolder.test(text));
}

function importGraphOf(
  root: string,
  base: string,
  changed: readonly string[],
  imports: "at run time" | "and of types" = "at run time",
) {
  const foundByWholeName = changed.filter(
    (file) => extname(file) === "" || !existsSync(join(root, file)),
  );
  const library = new Set(globSync("packages/*/src/**/*.{ts,tsx}", { cwd: root }).map(posix));
  const packages = [...workspaceAt(root)].flatMap(([directory, { name }]) =>
    name === undefined ? [] : [{ name, directory: posix(directory) }],
  );
  const readImportsOf = (text: string) =>
    imports === "at run time" ? withoutTypeImports(text) : text.replace(typesOfAWholeModule, "");
  const textOf = memoized((file) => {
    const path = join(root, file);
    if (!readable.has(extname(file)) || !existsSync(path)) return "";
    return readImportsOf(readFileSync(path, "utf8"));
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
      const entry = `${owner.directory}/src/index.ts`;
      return (
        sourceOf(owner.directory, module) ?? (existsSync(join(root, entry)) ? entry : undefined)
      );
    }
    const target = fileNamedBy(join(root, importer), specifier);
    if (target === undefined) return undefined;
    const file = posix(relative(root, target));
    const [, directory = "", module = ""] = builtModule.exec(file) ?? [];
    return sourceOf(directory, module) ?? file;
  };

  const reexportsNow = memoized((file) => reexportsIn(textOf(file)));
  const reexportsBefore = memoized((file) =>
    reexportsIn(readImportsOf(gitRun(["show", `${base}:${file}`], { cwd: root }).stdout)),
  );
  const modulesOf = memoized(
    (entry) =>
      new Map(
        [...reexportsNow(entry).sources].flatMap(([name, { specifier }]) => {
          const module = fileOf(entry, specifier);
          return module === undefined ? [] : [[name, module] as const];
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
      const isMoved =
        changed.includes(target) &&
        takesFromElsewhere(reexportsBefore(target), reexportsNow(target), names);
      return !isMoved && modules.every((module) => module !== undefined) ? modules : [target];
    });
  };

  const namedBy = (file: string): string[] => [
    ...filesNamedIn(textOf(file), join(root, file), root)
      .map((path) => posix(relative(root, path)))
      .filter(
        (path) =>
          extname(path) !== ".css" && !path.startsWith("..") && !path.includes("node_modules/"),
      ),
    ...foundByWholeName.filter((path) => textOf(file).includes(path)),
  ];

  const listedBy = (file: string): string[] => {
    const text = textOf(file);
    const listed = text.includes("modulesIn(")
      ? [...text.matchAll(folderBeside)].map(([, name = ""]) => `${name}/*.ts`)
      : [];
    return [...listed, ...globsIn(text)].flatMap((pattern) => {
      const beside = posixPath.join(posixPath.dirname(file), pattern);
      return [
        ...globSync(beside, { cwd: root }).map(posix),
        ...changed.filter((path) => matchesGlob(path, beside)),
      ];
    });
  };

  const readBy = memoized((file): readonly string[] => {
    const [, directory] = librarySource.exec(file) ?? [];
    if (directory !== undefined) {
      const own = ["build.mjs", "package.json", "tsconfig.json"].map(
        (name) => `${directory}/${name}`,
      );
      return [...importsOf(file), ...own];
    }
    return [
      ...importsOf(file),
      ...namedBy(file),
      ...listedBy(file),
      ...(everyBuild.test(textOf(file)) ? library : []),
    ];
  });

  const sceneOf = (entry: string): string[] => {
    const [, name] = storyFile.exec(entry) ?? [];
    const scene = `${scenes}/${name}.tsx`;
    return name !== undefined && existsSync(join(root, scene)) ? [scene] : [];
  };

  return {
    closureOf(entry: string): ReadonlySet<string> {
      const text = textOf(entry);
      const reached = new Set([
        entry,
        ...sceneOf(entry),
        ...filesListedIn(text, root),
        ...(listsEverySource(text) ? library : []),
      ]);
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

const storybookSetupFiles = "apps/storybook/{*.{ts,tsx},.storybook/*.ts}";
const storybookConfig = "e2e.storybook.config.ts";
const readsTheStories = /\b(?:storyIndex|indexedStoryFiles)\(|\bstoryFiles\b|"build-storybook"/;

export function configOf(file: string): string {
  if (file.startsWith("apps/storybook/")) return storybookConfig;
  if (file.startsWith("apps/stylex-consumer/")) return "e2e.stylex.config.ts";
  if (posixPath.dirname(file) !== "apps/playground/tests/dev") return "e2e.config.ts";
  return file.endsWith("-agent.model.e2e.ts") ? "e2e.agents.config.ts" : "e2e.dev.config.ts";
}

function setupsAt(root: string): string[] {
  const read = (file: string) => {
    const path = join(root, file);
    return existsSync(path) ? readFileSync(path, "utf8") : "";
  };
  const lists = [...read("vite.config.ts").matchAll(setupLists)].map(([list]) => list);
  const named = filesNamedIn(
    [read(sharedSetups), ...lists].join("\n"),
    join(root, "vite.config.ts"),
    root,
  );
  const setups = [join(root, sharedSetups), join(root, "scripts/browser-instances.ts"), ...named];
  return importClosure(setups, { atRunTime: true }).map((file) => posix(relative(root, file)));
}

function readsABuild(root: string, file: string): boolean {
  if (file.endsWith(".e2e.ts")) return true;
  if (file === storySpec) return false;
  const text = readFileSync(join(root, file), "utf8");
  if (file.startsWith("apps/storybook/tests/")) return readsTheStories.test(text);
  return file.startsWith("apps/playground/tests/")
    ? opensThePage(text)
    : runsThePlayground.test(text);
}

function reachedByBuild(
  root: string,
  base: string,
  changed: readonly string[],
  files: readonly string[],
): readonly string[] {
  if (changed.length === 0) return [];
  const playground = sectionReachOf({
    projectRoot: root,
    configFile: "e2e.config.ts",
    app: "apps/playground",
    sections: "apps/playground/src/sections",
    base,
  });
  const everyPlaygroundTest = playground.reachingEveryTest(changed) !== undefined;
  const reachesApp = memoized(
    (configFile) =>
      reachOf({
        projectRoot: root,
        configFile,
        apps: [configFile === storybookConfig ? "apps/storybook" : "apps/stylex-consumer"],
      }).firstReaching(changed) !== undefined,
  );
  const reachesConfig = memoized((configFile) =>
    importClosure([join(root, configFile)], { literalsFrom: root }).some((file) =>
      changed.includes(posix(relative(root, file))),
    ),
  );
  return files.filter((file) => {
    if (changed.includes(file) || reachesConfig(configOf(file))) return true;
    if (/^apps\/(?!playground\/)/.test(file)) return reachesApp(configOf(file));
    return everyPlaygroundTest || playground.reaches(file, changed);
  });
}

const gainsOnly = new Set(["package.json", "pnpm-lock.yaml"]);

function onlyGainsLines(root: string, base: string, file: string): boolean {
  const before = gitRun(["show", `${base}:${file}`], { cwd: root });
  const path = join(root, file);
  if (before.status !== 0 || !existsSync(path)) return false;
  const now = readFileSync(path, "utf8").split("\n");
  let at = -1;
  return before.stdout.split("\n").every((line) => {
    at = now.indexOf(line, at + 1);
    return at !== -1;
  });
}

export function factsOf(root: string, base: string, changed: readonly string[]): Facts {
  const graph = importGraphOf(root, base, changed);
  const graphWithTypes = importGraphOf(root, base, changed, "and of types");
  const files = globSync(testFiles, {
    cwd: root,
    exclude: (entry) => notTests.has(basename(entry)),
  }).map(posix);
  const e2e = files.filter((file) => file.endsWith(".e2e.ts"));
  const others = files.filter((file) => !file.endsWith(".e2e.ts"));
  const storybookSetup = globSync(storybookSetupFiles, { cwd: root }).map(posix);
  return {
    changed,
    readByEveryTest: [...everyRunReads, "vite.config.ts", ...setupsAt(root)].filter(
      (file) =>
        !(gainsOnly.has(file) && changed.includes(file) && onlyGainsLines(root, base, file)),
    ),
    readByEveryStory: storybookSetup
      .flatMap((file) => [...graph.closureOf(file)])
      .filter((file) => !librarySource.test(file)),
    vitest: new Map(
      others.map((file) => [
        file,
        (file.endsWith(".stories.tsx") ? graphWithTypes : graph).closureOf(file),
      ]),
    ),
    e2e,
    reachedByBuild: reachedByBuild(
      root,
      base,
      changed,
      files.filter((file) => readsABuild(root, file)),
    ),
    parts: new Map(graph.parts.map((part) => [part, graph.closureOf(part)])),
  };
}
