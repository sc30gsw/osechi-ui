import { existsSync, globSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join, posix as posixPath, relative, resolve } from "node:path";
import { storySpec } from "#/scripts/fails-first.ts";
import { everyRunReads, reachOf, workspaceAt } from "#/scripts/apps-reached.ts";
import { globsIn, importClosure, withoutTypeImports } from "#/scripts/import-closure.ts";
import { modelFilePatterns } from "#/scripts/formal-verification.ts";
import {
  onlyGainsExports,
  opensThePage,
  runsThePlayground,
  sectionReachOf,
} from "#/scripts/section-reach.ts";
import { sharedPropTypes } from "#/scripts/component-props.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { gitRun } from "#/scripts/git.ts";
import { fileNamedBy, posix } from "#/scripts/subpath.ts";
import { descendants, importsOf as importsIn, parseText, ts } from "#/scripts/syntax.ts";
import {
  caseFiles,
  isCase,
  isPlayedByComponent,
  scenes,
  unreachedComponents,
} from "#/scripts/pull-request-check/components.ts";
import type { Facts } from "#/scripts/pull-request-check/plan.ts";

type Target = { readonly file: string; readonly names: readonly string[] | "all" };

const statement = /\b(?:import|export)\s+([\w*{][^"';]*?)\s+from\s*["']([^"']+)["']/g;
const typesOfAWholeModule = /^import\s+type\s+\*[^;]*;/gm;
const bareOrCalled =
  /(?:(?<!export\s+)const\s+(\w+|\{[^}]*\})\s*=\s*\(?\s*await\s+)?\bimport\s*\(?\s*["']([^"']+)["']((?:\s*\))+\s*\??\.\s*\w)?/g;
const reexport = /\bexport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
const everyBuild = /["'`][^"'`\s]*(?:packages\/\*\/dist\/|\/dist(?:["'`]|\/\$\{))/;
const anyQuote = /["'`]/;
const holdsText: readonly ((node: ts.Node) => boolean)[] = [
  ts.isStringLiteralLikeNode,
  ts.isTemplateHead,
  ts.isTemplateMiddle,
  ts.isTemplateTail,
  ts.isRegularExpressionLiteral,
];
const testOfTheTools = /^tests\/[^/]+\.test\.ts$/;
const takesEveryComponent =
  /\bimport\s*\{[^}]*\bexportedComponents\b[^}]*\}\s*from\s*["']virtual:story-controls["']/;
const storyControls = "scripts/story-controls.ts";
const buildOfItsApp = /["'`](?:\.\.\/)+dist["'`]/;
const namesFoldersAsData = /^(?:scripts|\.source)\//;
const listsMutations = /^\.agents\/skills\/[^/]+\/checks\.ts$/;
const test = /\.(?:test|e2e)\.tsx?$/;
const runnerSettings = /^(?:vite|e2e(?:\.\w+)?)\.config\.ts$/;
const testSettings = "vite.config.ts";
const everySheet = /["'`]\.\/styles\.css["'`]\]/;
const listsFiles = /\b(?:readdirSync|globSync)\(/;
const sourceFolder = /["'`](?:\.\.\/)*(?:packages\/[^"'`\s]*\/|\*\/)?src(?:["'`]|\/[^"'`\s]*\*)/;
const listsTrackedFiles = /\btrackedFiles\(\)/;
const walksItsFolder = /\breaddirSync\([^]*\brecursive: true/;
const itsFolder = /new URL\("\.\/", import\.meta\.url\)/;
const runsFixtures = /,\s*"fixtures"\)/;
const importsEveryCheck = /\bimportChecks\(/;
const packageFolder = /^(?:apps|packages)\/[^/]+/;
const listedFiles = /["'`](\.?[\w-]+\/[^"'`\s$]*\*[^"'`\s$]*)["'`]/g;
const listedAnywhere =
  /\bglobSync\(\s*["'`](\*\*[^"'`\s$]*)["'`],\s*\{\s*cwd: (?:repositoryRoot|root)\b/g;
const listsTheE2eTests = /\bglobSync\(\w+\.tests\b/;
const e2eTests = "apps/**/*.e2e.ts";
const chartSetup = /\.chart\.ts$/;
const listedFolder = /\breaddirSync\(\s*["'`]([^"'`\s$*]+)["'`]/g;
const buildOutput = /^(?:apps|packages)\/[^/]+\/dist\//;
const builtModule = /^(packages\/[^/]+)\/dist\/(.+?)\.jsx?$/;
const librarySource = /^(packages\/[^/]+)\/src\//;
const storyFile = /^apps\/storybook\/src\/(\w+)\.stories\.tsx$/;
const componentName = /^[A-Z]/;
const sharedProps = posix(relative(repositoryRoot, sharedPropTypes));
const componentModule = /^packages\/[^/]+\/src\/([A-Z]\w*)\.tsx$/;
const bundlerGlob = /\bimport\.meta\.glob\b/;
const libraryEntry = /^packages\/[^/]+\/src\/index\.ts$/;
const namedFile = /["'`]([^"'`\s${}\\]+\.[A-Za-z][A-Za-z0-9]*)["'`]/g;
const folderBeside = /\bjoin\(import\.meta\.dirname,\s*["']([^"']+)["']\)/g;
const setupLists = /\b(?:globalSetup|setupFiles):\s*\[([^\]]*)\]/g;
const sharedSetups = "tests/support/project-setups.ts";
const readable = new Set([".ts", ".tsx", ".mjs", ".js"]);
const notTests = new Set(["node_modules", "dist", "fixtures", ".git"]);
const testFiles = [
  "{tests,packages,apps}/**/*.test.{ts,tsx}",
  e2eTests,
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

function namesTakenIn(text: string, clause: string): readonly string[] | "all" {
  const held = /^(?:\*\s+as\s+)?(\w+)$/.exec(clause.trim())?.[1];
  if (held === undefined) return namesIn(clause);
  const uses = [...text.matchAll(new RegExp(`(?<![\\w$])${held}\\b(?:\\??\\.(\\w+))?`, "g"))];
  const taken = uses.slice(1).map(([, name]) => name);
  return taken.length > 0 && taken.every((name) => name !== undefined) ? taken : "all";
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

function declarationOf(name: string, text: string): string {
  const start = text.search(new RegExp(`^export (?:const|function) ${name}\\b`, "m"));
  return start === -1 ? "" : (text.slice(start).split("\n\n")[0] ?? "");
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

function sourceOf(root: string, directory: string, module: string): string | undefined {
  return [".ts", ".tsx"]
    .map((end) => `${directory}/src/${module}${end}`)
    .find((file) => existsSync(join(root, file)));
}

function sourceFileOf(root: string, target: string): string | undefined {
  const file = posix(relative(root, target));
  if (!buildOutput.test(file)) return file;
  const [, directory = "", module = ""] = builtModule.exec(file) ?? [];
  return sourceOf(root, directory, module);
}

function filesNamedIn(text: string, file: string, root: string): string[] {
  return [...text.matchAll(namedFile)].flatMap(([, name = ""]) => {
    const [ownPackage = ""] = packageFolder.exec(posix(relative(root, file))) ?? [];
    const folders = new Set([root, join(root, ownPackage), dirname(file)]);
    return [...folders]
      .map((folder) => sourceFileOf(root, resolve(folder, name)))
      .filter((target) => target !== undefined)
      .map((target) => join(root, target))
      .filter((target) => existsSync(target));
  });
}

function withoutQuotedCode(file: string, text: string): string {
  const source = parseText(text, extname(file) === ".tsx" ? ".tsx" : ".ts");
  return descendants(source)
    .filter((node) => holdsText.some((test) => test(node)))
    .map((node) => [node.getStart(source), node.getEnd()] as const)
    .filter(([start, end]) => anyQuote.test(text.slice(start + 1, end - 1)))
    .reduceRight((code, [start, end]) => code.slice(0, start) + code.slice(end), text);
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
  const deleted = changed.filter((file) => !existsSync(join(root, file)));
  const filesMatching = (patterns: readonly string[], leftOut: ReadonlySet<string> = new Set()) => [
    ...globSync(patterns, { cwd: root, exclude: (entry) => leftOut.has(basename(entry)) }).map(
      posix,
    ),
    ...deleted.filter((file) => patterns.some((pattern) => posixPath.matchesGlob(file, pattern))),
  ];
  const listingsTakenBy = (entry: string): string =>
    [...textOf(entry).matchAll(statement)]
      .flatMap(([, clause = "", specifier = ""]) => {
        const module = fileOf(entry, specifier);
        const names = namesIn(clause);
        if (module === undefined || library.has(module) || names === "all") return [];
        return names.map((name) => declarationOf(name, textOf(module)));
      })
      .filter((declaration) => listsFiles.test(declaration))
      .join("\n");
  const filesListedIn = (entry: string, own: string): readonly string[] => {
    const text = `${own}\n${listingsTakenBy(entry)}`;
    const tracked = listsTrackedFiles.test(text) ? changed : [];
    if (!listsFiles.test(text)) return tracked;
    const [ownPackage] = packageFolder.exec(entry) ?? [];
    const patterns = [...text.matchAll(listedFiles)].map(([, pattern = ""]) => pattern);
    const besideCharts = patterns
      .filter((pattern) => chartSetup.test(pattern))
      .map((pattern) => `${posixPath.dirname(pattern)}/*.*`);
    const listed = filesMatching(
      [
        ...patterns,
        ...besideCharts,
        ...(listsTheE2eTests.test(text) ? [e2eTests] : []),
        ...(ownPackage === undefined ? [] : patterns.map((each) => `${ownPackage}/${each}`)),
        ...[...text.matchAll(listedAnywhere)].map(([, pattern = ""]) => pattern),
        ...[...text.matchAll(listedFolder)].map(([, folder = ""]) => `${folder}/*.*`),
      ],
      notTests,
    );
    return [...tracked, ...listed];
  };
  const filesWalkedBy = (entry: string, text: string) =>
    walksItsFolder.test(text) && itsFolder.test(text)
      ? filesMatching([`${posixPath.dirname(entry)}/**/*.*`])
      : [];
  const checksImportedBy = (text: string) =>
    importsEveryCheck.test(text) ? filesMatching([".agents/skills/*/checks.ts"]) : [];
  const fixturesRunBy = (entry: string, text: string) => {
    const [ownPackage] = packageFolder.exec(entry) ?? [];
    return ownPackage !== undefined && runsFixtures.test(text)
      ? filesMatching([`${ownPackage}/fixtures/{,.*/}**/*.{ts,tsx}`])
      : [];
  };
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
  const codeOf = memoized((file) => {
    const text = textOf(file);
    return listsFiles.test(text) ||
      listsTrackedFiles.test(text) ||
      text.includes("/dist") ||
      everySheet.test(text) ||
      takesEveryComponent.test(text)
      ? withoutQuotedCode(file, text)
      : text;
  });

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
        sourceOf(root, owner.directory, module) ??
        (existsSync(join(root, entry)) ? entry : undefined)
      );
    }
    const target = fileNamedBy(join(root, importer), specifier);
    return target === undefined ? undefined : sourceFileOf(root, target);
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

  const isMovedIn = (entry: string, names: readonly string[]) =>
    changed.includes(entry) &&
    takesFromElsewhere(reexportsBefore(entry), reexportsNow(entry), names);

  const importsOf = (file: string): string[] => {
    const text = textOf(file);
    const targets = [...text.matchAll(statement), ...text.matchAll(bareOrCalled)].flatMap(
      ([, clause = "", specifier = "", takesAPart]): Target[] => {
        const target = fileOf(file, specifier);
        const names = takesAPart === undefined ? namesTakenIn(text, clause) : "all";
        return target === undefined ? [] : [{ file: target, names }];
      },
    );
    return targets.flatMap(({ file: target, names }) => {
      if (names === "all" || !librarySource.test(target)) return [target];
      const modules = names.map((name) => modulesOf(target).get(name));
      return !isMovedIn(target, names) && modules.every((module) => module !== undefined)
        ? modules
        : [target];
    });
  };

  const namedBy = memoized((file): readonly string[] => [
    ...filesNamedIn(textOf(file), join(root, file), root)
      .map((path) => posix(relative(root, path)))
      .filter(
        (path) =>
          extname(path) !== ".css" && !path.startsWith("..") && !path.includes("node_modules/"),
      ),
    ...foundByWholeName.filter((path) => textOf(file).includes(path)),
  ]);

  const globbedBy = memoized((file): readonly string[] =>
    filesMatching(
      globsIn(textOf(file)).map((pattern) => posixPath.join(posixPath.dirname(file), pattern)),
    ),
  );

  const listedBy = memoized((file): readonly string[] =>
    textOf(file).includes("modulesIn(")
      ? filesMatching(
          [...textOf(file).matchAll(folderBeside)].map(([, name = ""]) =>
            posixPath.join(posixPath.dirname(file), name, "*.ts"),
          ),
        )
      : [],
  );

  const onlyViteRuns = memoized(
    (file) => extname(file) === ".tsx" || textOf(file).search(bundlerGlob) !== -1,
  );
  const runsWhatItNames = (file: string, named: string) =>
    !test.test(named) && !(testOfTheTools.test(file) && onlyViteRuns(named));
  const namesItsAppsBuild = (file: string) =>
    file.startsWith("apps/") && buildOfItsApp.test(codeOf(file));

  const readBy = memoized((file): readonly string[] => {
    const [, directory] = librarySource.exec(file) ?? [];
    if (directory !== undefined) {
      const own = ["build.ts", "package.json", "tsconfig.json"].map(
        (name) => `${directory}/${name}`,
      );
      return [...importsOf(file), ...own];
    }
    return [
      ...importsOf(file),
      ...(listsMutations.test(file)
        ? []
        : namedBy(file).filter((path) => runsWhatItNames(file, path))),
      ...listedBy(file),
      ...(takesEveryComponent.test(codeOf(file)) ? [...library, storyControls] : []),
      ...(!namesFoldersAsData.test(file) &&
      everyBuild.test(codeOf(file)) &&
      !namesItsAppsBuild(file)
        ? library
        : []),
    ];
  });

  const sceneOf = (entry: string): string[] => {
    const [, name] = storyFile.exec(entry) ?? [];
    const scene = `${scenes}/${name}.tsx`;
    return name !== undefined && (deleted.includes(scene) || existsSync(join(root, scene)))
      ? [scene]
      : [];
  };

  return {
    textOf,
    components: new Map(
      [...library].flatMap((it) => {
        const [, name] = componentModule.exec(it) ?? [];
        return name === undefined ? [] : [[name, it] as const];
      }),
    ),
    besideTheCases(entry: string): ReadonlySet<string> {
      const reached = new Set([entry]);
      for (const file of reached)
        for (const next of [
          ...importsOf(file),
          ...globbedBy(file),
          ...namedBy(file),
          ...(takesEveryComponent.test(codeOf(file)) ? [storyControls] : []),
        ])
          if (!isCase(next) && !runnerSettings.test(next)) reached.add(next);
      return reached;
    },
    closureOf(entry: string): ReadonlySet<string> {
      const text = codeOf(entry);
      const listed = filesListedIn(entry, text);
      const ownScene = sceneOf(entry);
      const isAnotherScene = (file: string) =>
        storyFile.test(entry) && posixPath.dirname(file) === scenes && !ownScene.includes(file);
      const followedFrom = (file: string) => [
        ...readBy(file),
        ...(namesItsAppsBuild(file) && !testOfTheTools.test(entry) ? library : []),
        ...globbedBy(file).filter((next) => !isAnotherScene(next)),
      ];
      const reached = new Set([
        entry,
        ...ownScene,
        ...fixturesRunBy(entry, text),
        ...listed.filter((file) => !test.test(file)),
        ...(listsEverySource(text) ? library : []),
      ]);
      for (const file of reached)
        for (const next of runnerSettings.test(file) ? [] : followedFrom(file)) reached.add(next);
      const [settingsReached = [], others = []] = [true, false].map((isSettings) =>
        [...reached].filter((file) => runnerSettings.test(file) === isSettings),
      );
      const onlyRead = [...listed, ...filesWalkedBy(entry, text), ...others.flatMap(namedBy)];
      const imported = new Set([...settingsReached, ...checksImportedBy(text)]);
      for (const file of imported)
        for (const next of [...importsOf(file), ...listedBy(file)]) imported.add(next);
      return new Set([...reached, ...onlyRead, ...imported]);
    },
    exportsUnreached(): string[] {
      const isUnreached = memoized((module) => {
        const reads = this.closureOf(module);
        return !changed.some((file) => reads.has(file));
      });
      return [...library]
        .filter((entry) => libraryEntry.test(entry))
        .flatMap((entry) =>
          [...modulesOf(entry)].flatMap(([name, module]) =>
            componentName.test(name) && !isMovedIn(entry, [name]) && isUnreached(module)
              ? [name]
              : [],
          ),
        )
        .toSorted();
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

function modelsReachedIn(root: string, changed: readonly string[]): readonly string[] {
  return globSync(modelFilePatterns, {
    cwd: root,
    exclude: (entry) => notTests.has(basename(entry)),
  })
    .map(posix)
    .filter((model) =>
      importClosure([join(root, model)]).some((file) =>
        changed.includes(posix(relative(root, file))),
      ),
    );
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
  const lists = [...read(testSettings).matchAll(setupLists)].map(([list]) => list);
  const named = filesNamedIn(
    [read(sharedSetups), ...lists].join("\n"),
    join(root, testSettings),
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
    : runsThePlayground.test(text) && runsThePlayground.test(withoutQuotedCode(file, text));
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
    changed,
  });
  const everyPlaygroundTest = playground.reachingEveryTest(changed) !== undefined;
  const reachOfConfig = memoized((configFile) =>
    reachOf({
      projectRoot: root,
      configFile,
      apps: [configFile === storybookConfig ? "apps/storybook" : "apps/stylex-consumer"],
      changed,
    }),
  );
  const reachesApp = memoized(
    (configFile) => reachOfConfig(configFile).firstReaching(changed) !== undefined,
  );
  const reachesConfig = memoized((configFile) =>
    importClosure([join(root, configFile)], { literalsFrom: root }).some((file) =>
      changed.includes(posix(relative(root, file))),
    ),
  );
  return files.filter((file) => {
    if (changed.includes(file) || reachesConfig(configOf(file))) return true;
    if (/^apps\/(?!playground\/)/.test(file)) {
      const configFile = configOf(file);
      const imported = reachOfConfig(configFile).closureOf([join(root, file)]);
      return reachesApp(configFile) || imported.some((path) => changed.includes(path));
    }
    return everyPlaygroundTest || playground.reaches(file, changed);
  });
}

const contrastExceptions = "tests/support/contrast-exceptions";
const elementKeys = "packages/core/src/defaults.ts";
const keyLine = /^\s+(?:\| "(\w+)"|(\w+): (?:true|"text"),)$/;
const gainsOnly = new Set(["package.json", "pnpm-lock.yaml"]);

function linesGained(root: string, base: string, file: string): string[] | undefined {
  const before = gitRun(["show", `${base}:${file}`], { cwd: root });
  const path = join(root, file);
  if (before.status !== 0 || !existsSync(path)) return undefined;
  const kept = before.stdout.split("\n");
  let at = 0;
  const gained = readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => {
      if (at === kept.length || line !== kept[at]) return true;
      at += 1;
      return false;
    });
  return at === kept.length ? gained : undefined;
}

function statementsIn(text: string): string[] {
  const source = parseText(text, ".tsx");
  return [
    ...source.statements
      .filter((statement) => !ts.isImportDeclaration(statement))
      .map((statement) => statement.getText(source)),
    ...importsIn(source).flatMap(({ specifier, names, node }) =>
      names.length === 0
        ? [node.getText(source)]
        : names.map(({ imported, local }) => `${imported} as ${local} from ${specifier}`),
    ),
  ];
}

function changesAStatement(root: string, base: string, file: string): boolean {
  const before = gitRun(["show", `${base}:${file}`], { cwd: root });
  const path = join(root, file);
  if (before.status !== 0) return false;
  if (!existsSync(path)) return true;
  const now = readFileSync(path, "utf8");
  const old = statementsIn(before.stdout);
  const added = parseText(now, ".tsx")
    .statements.filter((statement) => ts.isExpressionStatement(statement))
    .some((statement) => !old.includes(statement.getText()));
  return added || !new Set(old).isSubsetOf(new Set(statementsIn(now)));
}

function readByEveryTestIn(root: string, base: string, changed: readonly string[]): string[] {
  return [...everyRunReads, testSettings, ...setupsAt(root)].filter(
    (file) =>
      !(
        gainsOnly.has(file) &&
        changed.includes(file) &&
        linesGained(root, base, file) !== undefined
      ),
  );
}

function onlyGainsUnusedKeys(root: string, base: string, changed: readonly string[]): boolean {
  const gained = linesGained(root, base, elementKeys);
  if (gained === undefined || gained.length === 0) return false;
  const named = gained.flatMap((line) => keyLine.exec(line)?.slice(1).filter(Boolean) ?? []);
  const keys = new Set(named);
  return (
    named.length === gained.length &&
    gained.length === 2 * keys.size &&
    gitRun(
      [
        "grep",
        "--quiet",
        "--word-regexp",
        "--fixed-strings",
        ...[...keys].flatMap((key) => ["-e", key]),
        "--",
        "*.ts",
        "*.tsx",
        ...changed.map((file) => `:(exclude,literal)${file}`),
      ],
      { cwd: root },
    ).status === 1
  );
}

function reachingIn(root: string, base: string, changed: readonly string[]): readonly string[] {
  return changed.includes(elementKeys) && onlyGainsUnusedKeys(root, base, changed)
    ? changed.filter((file) => file !== elementKeys)
    : changed;
}

function ofNewPartsIn(root: string, base: string, changed: readonly string[]) {
  const isAdded = (file: string) =>
    existsSync(join(root, file)) &&
    gitRun(["cat-file", "-e", `${base}:${file}`], { cwd: root }).status !== 0;
  const added = new Set(
    changed.flatMap((file) => {
      const name = componentModule.exec(file)?.[1];
      return name !== undefined && isAdded(file) ? [name] : [];
    }),
  );
  const ofOnePart = (folder: string) =>
    new Set(
      changed.filter(
        (file) =>
          posixPath.dirname(file) === folder &&
          added.has(basename(file, extname(file))) &&
          isAdded(file),
      ),
    );
  return { scenes: ofOnePart(scenes), contrast: ofOnePart(contrastExceptions) };
}

function testsAt(root: string): string[] {
  return globSync(testFiles, {
    cwd: root,
    exclude: (entry) => notTests.has(basename(entry)),
  }).map(posix);
}

export function unreachedIn(
  root: string,
  base: string,
  edited: readonly string[],
): readonly string[] {
  const changed = reachingIn(root, base, edited);
  const readByAll = readByEveryTestIn(root, base, changed);
  const isReadByAll = (file: string) =>
    readByAll.includes(file) ||
    libraryEntry.test(file) ||
    (isCase(file) && !existsSync(join(root, file)));
  const { contrast } = ofNewPartsIn(root, base, changed);
  const reaching = changed.filter(
    (file) =>
      !(libraryEntry.test(file) && onlyGainsExports(root, base, file)) && !contrast.has(file),
  );
  if (reaching.some(isReadByAll)) return [];
  const graph = importGraphOf(root, base, changed);
  const graphWithTypes = importGraphOf(root, base, changed, "and of types");
  const cases = globSync(caseFiles, { cwd: root }).map(posix);
  const playedByComponent = testsAt(root).filter(
    (file) => file !== storySpec && isPlayedByComponent(graph.textOf(file)),
  );
  return unreachedComponents(
    {
      ...graph,
      closureWithTypesOf: (file) => graphWithTypes.closureOf(file),
      cases,
      playedByComponent,
    },
    reaching,
  );
}

export function factsOf(root: string, base: string, edited: readonly string[]): Facts {
  const changed = reachingIn(root, base, edited);
  const graph = importGraphOf(root, base, changed);
  const graphWithTypes = importGraphOf(root, base, changed, "and of types");
  const files = testsAt(root);
  const e2e = files.filter((file) => file.endsWith(".e2e.ts"));
  const others = files.filter((file) => !file.endsWith(".e2e.ts"));
  const ofNewParts = ofNewPartsIn(root, base, changed);
  const storybookSetup = globSync(storybookSetupFiles, { cwd: root }).map(posix);
  return {
    changed,
    readByEveryTest: readByEveryTestIn(root, base, changed),
    storiesAltered: changed.filter(
      (file) => storyFile.test(file) && changesAStatement(root, base, file),
    ),
    unreachedExports: graphWithTypes.exportsUnreached(),
    declaresSharedProps: graphWithTypes.closureOf(sharedProps),
    readByEveryStory: storybookSetup
      .flatMap((file) => [...graph.closureOf(file)])
      .filter(
        (file) =>
          !librarySource.test(file) &&
          !ofNewParts.scenes.has(file) &&
          !ofNewParts.contrast.has(file),
      ),
    vitest: new Map(
      others.map((file) => [
        file,
        (file.endsWith(".stories.tsx") ? graphWithTypes : graph).closureOf(file),
      ]),
    ),
    e2e,
    modelsReached: modelsReachedIn(root, changed),
    reachedByBuild: reachedByBuild(
      root,
      base,
      changed,
      files.filter((file) => readsABuild(root, file)),
    ),
    parts: new Map(graph.parts.map((part) => [part, graph.closureOf(part)])),
  };
}
