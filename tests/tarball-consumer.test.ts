import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import type { Browser, Page } from "playwright";
import semver from "semver";
import { afterAll, beforeAll, describe, expect, test } from "vite-plus/test";
import { pnpmSettings } from "#/scripts/pnpm-settings.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";
import { solidPackages } from "#/scripts/newest-releases.ts";
import { allowedRuntimeDependencies } from "#/scripts/runtime-dependencies.ts";
import { stateOf, tabNamed } from "#/apps/playground/tests/support/tabs.ts";
import { browserType, enginesToVerify } from "#/scripts/browser-engines.ts";
import { isRelative } from "#/scripts/subpath.ts";
import {
  descendants,
  firstLine,
  moduleSpecifierOf,
  parse,
  sharedSettings,
  ts,
} from "#/scripts/syntax.ts";
import {
  type RunningServer,
  startServer,
  viteOnAFreePort,
} from "#/tests/support/server-process.ts";
import { askPackageManager } from "#/scripts/package-manager.ts";
import {
  type ExportTarget,
  type Manifest,
  componentLibraries,
  installedVersions,
  libraryNames,
  libraryPackages,
  packageManagerAnswerTimeout,
  repositoryRoot,
  rootManifest,
} from "#/tests/support/workspace.ts";

const [library] = componentLibraries;
const libraryName = library.manifest.name ?? "";
const fixtures = join(repositoryRoot, "tests/fixtures/tarball-consumer");
const typeCheckedFixtures = [
  "agent-reach.tsx",
  "form-rules.ts",
  "parts-columns.ts",
  "registered-modals.tsx",
];
const installAndBuildTimeout = 240_000;
const packTimeout = packageManagerAnswerTimeout * libraryPackages.length;
const seams = allowedRuntimeDependencies();
const fromOutsideTheRepository = seams.map(({ dependency }) => dependency);
const settingsAConsumerWrites = ["plugins"];
const subpathImportPrefix = "#";
const settingsOfAnAppInThisRepository = join(repositoryRoot, "apps/playground/tsconfig.json");
const [engine] = enginesToVerify();
const servers: [label: string, command: string[]][] = [
  ["the built server in plain Node", ["node", "dist/server/node.js"]],
  ["the development server", ["node_modules/.bin/vp", "dev", ...viteOnAFreePort]],
];

type Packed = {
  path: string;
  directory: string;
  manifest: Manifest;
  tarball: string;
  files: string[];
};

let app: string;
let packed: Packed[] = [];
let clientModulesWithButtonOnly: string[] = [];
let clientModulesWithACustomPart: string[] = [];
let typeErrorsOfACustomPart: string;

function run(command: string, args: string[], directory: string): string {
  return execFileSync(command, args, {
    cwd: directory,
    encoding: "utf8",
    env: { ...process.env, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function clientModules(): string[] {
  const assets = join(app, "dist/client/assets");
  return readdirSync(assets)
    .filter((file) => file.endsWith(".js.map"))
    .flatMap((file) => {
      const { sources, sourceRoot = "" } = JSON.parse(readFileSync(join(assets, file), "utf8")) as {
        sources: string[];
        sourceRoot?: string;
      };
      return sources.map((source) => resolve(assets, sourceRoot, source));
    })
    .map((module) => (existsSync(module) ? realpathSync(module) : module));
}

function besideTheLibrary(name = libraryName): string {
  return join(realpathSync(join(app, "node_modules", name)), ...name.split("/").map(() => ".."));
}

function installedManifest(name: string, dependent = libraryName): Manifest {
  return JSON.parse(
    readFileSync(join(besideTheLibrary(dependent), name, "package.json"), "utf8"),
  ) as Manifest;
}

function ofTheSdk(modules: string[]): string[] {
  const packages = seams
    .filter((entry) => entry.library === libraryName)
    .map(({ dependency }) => realpathSync(join(besideTheLibrary(), dependency)));
  return modules.filter((module) => packages.some((home) => module.startsWith(`${home}/`)));
}

function componentsOfTheSdk(modules: string[]): string[] {
  return [
    ...new Set(
      ofTheSdk(modules).flatMap(
        (module) => /\/dist\/components\/([^/]+)\//.exec(module)?.[1] ?? [],
      ),
    ),
  ];
}

function buildWith(appSource: string): void {
  copyFileSync(join(fixtures, appSource), join(app, "src/App.tsx"));
  run(join(app, "node_modules/.bin/vp"), ["build", "--sourcemap"], app);
}

function compilerOptionsOf(settings: string): Record<string, unknown> {
  const { compilerOptions } = JSON.parse(readFileSync(settings, "utf8")) as {
    compilerOptions: Record<string, unknown>;
  };
  return compilerOptions;
}

function typeErrors(project = app): string {
  try {
    run(join(app, "node_modules/.bin/tsc"), ["--project", project], app);
    return "";
  } catch (error) {
    const { stdout, stderr } = error as { stdout?: string; stderr?: string };
    return `${stdout ?? ""}${stderr ?? ""}` || String(error);
  }
}

function packInto(destination: string, directory: string): Pick<Packed, "tarball" | "files"> {
  const answer = askPackageManager(["pm", "pack", "--json", "--pack-destination", destination], {
    cwd: directory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: packageManagerAnswerTimeout,
  });
  const result: unknown = JSON.parse(answer);
  const filename =
    typeof result === "object" && result !== null && "filename" in result
      ? result.filename
      : undefined;
  const files =
    typeof result === "object" && result !== null && "files" in result ? result.files : undefined;
  if (typeof filename !== "string" || !Array.isArray(files)) {
    throw new Error(
      `${directory}: the pack named no tarball or listed no files. It answered: ${answer}`,
    );
  }
  return { tarball: filename, files: files.map((file: { path: string }) => file.path) };
}

function exportedFiles(target: ExportTarget | undefined): string[] {
  if (target === undefined || target === null) return [];
  if (typeof target === "string") return [target.replace(/^\.\//, "")];
  return Object.values(target).flatMap(exportedFiles);
}

function filesOfPattern(directory: string, file: string): string[] {
  const found = file.includes("*") ? globSync(file, { cwd: directory }) : [];
  return found.length === 0 ? [file] : found.map((each) => each.split(sep).join("/"));
}

function filesBeside(directory: string, exported: string[]): string[] {
  const folders = new Set(exported.flatMap((file) => file.split("/").slice(0, 1)));
  return [...folders].flatMap((folder) =>
    globSync(`${folder}/**`, { cwd: directory, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => relative(directory, join(entry.parentPath, entry.name)).split(sep).join("/")),
  );
}

beforeAll(() => {
  app = mkdtempSync(join(tmpdir(), "tarball-consumer-"));
  packed = libraryPackages.map((library) => ({ ...library, ...packInto(app, library.directory) }));
}, packTimeout);

afterAll(() => {
  rmSync(app, { recursive: true, force: true });
});

test(
  "every library exports a file, and the tarball the consumer installs holds every file its exports name and every file in their folders",
  { tags: ["rule:library-exports-file-packed"] },
  () => {
    const violations = packed.flatMap(({ path, directory, manifest, files }) => {
      const exported = [
        ...new Set(
          exportedFiles(manifest.exports).flatMap((file) => filesOfPattern(directory, file)),
        ),
      ];
      const needed = [...new Set([...exported, ...filesBeside(directory, exported)])];
      return [
        ...(exported.length === 0 ? [`${path}: package "${manifest.name}" exports no file.`] : []),
        ...needed
          .filter((file) => !files.includes(file))
          .map(
            (file) =>
              `${path}: the packed tarball of "${manifest.name}" leaves out ${file}, which "exports" names or which sits in the folder of a file they name.`,
          ),
      ];
    });

    expect(packed.length).toBeGreaterThan(1);
    expect(violations).toEqual([]);
  },
);

describe("installed into a consumer outside the workspace", () => {
  beforeAll(() => {
    const { catalog } = pnpmSettings();
    const tarballs = packed.map(({ directory, manifest, tarball }): [string, string] => [
      manifest.name ?? directory,
      `file:${tarball}`,
    ]);
    const versionOf = (name: string) => catalog[name];
    mkdirSync(join(app, "src"));
    copyFileSync(join(fixtures, "vite.config.ts"), join(app, "vite.config.ts"));
    for (const fixture of typeCheckedFixtures) {
      copyFileSync(join(fixtures, fixture), join(app, "src", fixture));
    }
    writeFileSync(
      join(app, "package.json"),
      JSON.stringify({
        name: "tarball-consumer",
        private: true,
        type: "module",
        packageManager: rootManifest().packageManager,
        dependencies: {
          "@solidjs/web": versionOf("@solidjs/web"),
          ...Object.fromEntries(tarballs),
          "solid-js": versionOf("solid-js"),
        },
        devDependencies: {
          "@solidjs/vite-plugin": versionOf("@solidjs/vite-plugin"),
          typescript: versionOf("typescript"),
          vite: versionOf("vite"),
          "vite-plus": versionOf("vite-plus"),
        },
      }),
    );
    writeFileSync(
      join(app, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          ...compilerOptionsOf(sharedSettings),
          ...compilerOptionsOf(settingsOfAnAppInThisRepository),
          customConditions: [],
          strict: true,
        },
        include: ["src"],
      }),
    );
    writeFileSync(
      join(app, workspaceFile),
      [
        "overrides:",
        `  "vite@*": ${JSON.stringify(versionOf("vite"))}`,
        "peerDependencyRules:",
        "  allowAny:",
        "    - vite",
        "",
      ].join("\n"),
    );
    run("pnpm", ["install", "--prefer-offline", "--ignore-scripts"], app);
    buildWith("ButtonApp.tsx");
    clientModulesWithButtonOnly = clientModules();
    buildWith("CustomPartsApp.tsx");
    clientModulesWithACustomPart = clientModules();
    typeErrorsOfACustomPart = typeErrors();
    buildWith("TabsApp.tsx");
  }, installAndBuildTimeout);

  test("a consumer that names every library by its packed tarball gets one copy of each, the one the component library resolves when it names it as a peer, and gets each package from outside the repository as a dependency of the library that names it, at the version the catalog pins, without listing it", () => {
    const consumer = JSON.parse(readFileSync(join(app, "package.json"), "utf8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    const { catalog } = pnpmSettings();

    const settings = readFileSync(join(app, workspaceFile), "utf8");
    const resolvedByTheLibrary = libraryNames.filter(
      (name) => name === libraryName || name in (library.manifest.peerDependencies ?? {}),
    );
    for (const name of libraryNames) {
      expect(consumer.dependencies[name], `${name} in the consumer's own manifest`).toMatch(
        /\.tgz$/,
      );
      expect(settings.includes(name), `${name} in the consumer's ${workspaceFile}`).toBe(false);
    }
    expect(resolvedByTheLibrary).toContain(libraryName);
    for (const name of resolvedByTheLibrary) {
      expect(realpathSync(join(besideTheLibrary(), name)), name).toBe(
        realpathSync(join(app, "node_modules", name)),
      );
    }
    expect(fromOutsideTheRepository).not.toEqual([]);
    expect(
      Object.keys({ ...consumer.dependencies, ...consumer.devDependencies }).filter((name) =>
        fromOutsideTheRepository.includes(name),
      ),
    ).toEqual([]);
    for (const { dependency, library: dependent } of seams) {
      expect(installedManifest(dependency, dependent).version, dependency).toBe(
        catalog[dependency],
      );
    }
  });

  test(
    "the packed component library names each library of this repository it peers at the exact version that library ships at",
    { tags: ["rule:library-runtime-dependency"] },
    () => {
      const peers = Object.entries(installedManifest(libraryName).peerDependencies ?? {}).filter(
        ([name]) => libraryNames.includes(name),
      );

      expect(peers).not.toEqual([]);
      for (const [name, range] of peers) {
        expect(range, `${libraryName} peers ${name}`).toBe(installedManifest(name).version);
      }
    },
  );

  test(
    "the consumer installs one copy of every package on the Solid 2 channel: each it names at the release the catalog pins, and each other one inside the range the installed packages it names give for it",
    { tags: ["rule:consumer-outside-workspace"] },
    () => {
      const { catalog } = pnpmSettings();
      const manifestIn = (path: string) =>
        JSON.parse(readFileSync(join(path, "package.json"), "utf8")) as Manifest;
      const own = manifestIn(app);
      const named = Object.keys({ ...own.dependencies, ...own.devDependencies });
      const requirers = installedVersions(named, app).map(({ name, version, path }) => {
        if (path === undefined)
          throw new Error(`${name}@${version}: the package manager gives no path for it.`);
        return manifestIn(path);
      });
      const installed = installedVersions(solidPackages, app);
      const problems = solidPackages.flatMap((name) => {
        const copies = installed.filter((each) => each.name === name).map(({ version }) => version);
        const [version] = copies;
        if (version === undefined || copies.length > 1) {
          return [`${name}: ${copies.length} copies (${copies.join(", ")}), not one`];
        }
        if (named.includes(name)) {
          return version === catalog[name]
            ? []
            : [
                `${name} ${version}, not ${catalog[name] ?? "a pinned release"}, which the catalog pins`,
              ];
        }
        const ranges = requirers.flatMap(
          (manifest) =>
            manifest.dependencies?.[name] ?? manifest.optionalDependencies?.[name] ?? [],
        );
        if (ranges.length === 0) return [`${name}: no package the consumer names requires it`];
        return ranges
          .filter((range) => !semver.satisfies(version, range))
          .map(
            (range) =>
              `${name} ${version}, outside ${range}, which a package the consumer names gives`,
          );
      });

      expect(problems).toEqual([]);
    },
  );

  test("the consumer's Vite configuration sets nothing but the Solid plugin: no dependency optimisation, no StyleX plugin, no alias", () => {
    const config = readFileSync(join(app, "vite.config.ts"), "utf8");
    const settings = [...config.matchAll(/^ {2}(\w+):/gm)].map(([, name]) => name);

    expect(settings).toEqual(settingsAConsumerWrites);
    expect(config).not.toMatch(/stylex|optimizeDeps|alias/);
  });

  test(
    "the consumer's app and every type the library hands it pass a strict type check against the installed tarballs, with the repository's compiler settings",
    { tags: ["rule:library-dist-needs-no-stylex"] },
    () => {
      expect(typeErrors()).toBe("");
    },
  );

  test(
    "the declarations of every component library pass a strict nodenext check with no library check skipped",
    { tags: ["rule:library-dist-needs-no-stylex"] },
    () => {
      const directory = join(app, "nodenext-check");
      mkdirSync(directory);
      writeFileSync(
        join(directory, "index.ts"),
        componentLibraries
          .map(
            ({ manifest }, index) => `export type * as Library${index} from "${manifest.name}";\n`,
          )
          .join(""),
      );
      writeFileSync(
        join(directory, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            module: "nodenext",
            moduleResolution: "nodenext",
            target: "ESNext",
            jsx: "preserve",
            jsxImportSource: "@solidjs/web",
            strict: true,
            noEmit: true,
            skipLibCheck: false,
            types: [],
          },
          include: ["index.ts"],
        }),
      );

      const ownErrors = typeErrors(directory)
        .split(/\n(?=\S)/)
        .filter(
          (error) => error.trim() !== "" && !/^node_modules\/\.pnpm\/(?!@osechi)/.test(error),
        );

      expect(ownErrors).toEqual([]);
    },
  );

  test(
    "no module a library ships in dist names a subpath import, and each relative one names a file the tarball holds",
    { tags: ["rule:library-build-rewrites-specifier"] },
    () => {
      const violations = libraryPackages.flatMap(({ manifest }) => {
        const installed = realpathSync(join(app, "node_modules", manifest.name ?? ""));
        const files = globSync("dist/**/*.{js,jsx,mjs}", { cwd: installed });
        return files.flatMap((file) =>
          descendants(parse(join(installed, file))).flatMap((node) => {
            const specifier = moduleSpecifierOf(node);
            if (!specifier || !ts.isStringLiteralLikeNode(specifier)) return [];
            const where = `${manifest.name}/${file}: ${firstLine(node)}`;
            if (specifier.text.startsWith(subpathImportPrefix)) {
              return [`${where} names a subpath import, which a consumer's tools may not resolve.`];
            }
            return isRelative(specifier.text) &&
              !existsSync(resolve(installed, dirname(file), specifier.text))
              ? [`${where} names a file the tarball does not hold.`]
              : [];
          }),
        );
      });

      expect(violations).toEqual([]);
    },
  );

  test("a consumer that renders only a Button bundles the SDK's button and no other component of it, by the source maps of its build, and one that renders Tabs bundles its tabs", () => {
    expect(clientModulesWithButtonOnly).not.toEqual([]);
    expect(componentsOfTheSdk(clientModulesWithButtonOnly)).toEqual(["button"]);
    expect(componentsOfTheSdk(clientModules())).toContain("tabs");
  });

  test("a consumer that makes its own dialog from the ui-sdk entry, and lists no package of the SDK, passes a strict type check and bundles the SDK's dialog and no component of it that the page does not use", () => {
    expect(typeErrorsOfACustomPart).toBe("");
    expect(componentsOfTheSdk(clientModulesWithACustomPart).sort()).toEqual(["button", "dialog"]);
  });

  describe.each(servers)(`served by %s, in ${engine}`, (_, command) => {
    let browser: Browser;
    let server: RunningServer;
    let page: Page;
    const problems: string[] = [];

    beforeAll(async () => {
      server = await startServer({ directory: app, command });
      browser = await browserType(engine).launch();
      page = await browser.newPage();
      page.on("console", (message) => {
        if (message.type() === "error" || message.type() === "warning") {
          problems.push(message.text());
        }
      });
      page.on("pageerror", (error) => problems.push(String(error)));
      await page.goto(server.url, { waitUntil: "networkidle" });
    }, installAndBuildTimeout);

    afterAll(async () => {
      await browser.close();
      await server.stop();
    });

    test("the consumer's Tabs arrive rendered, hydrate, and select by click and by arrow key, with no console error or warning", async () => {
      const state = () => stateOf(page, "Consumer", ["One", "Two"]);

      expect(await (await fetch(server.url)).text()).toContain('role="tablist"');
      expect(await state()).toMatchObject({ selected: "One", shown: ["One panel"] });

      await tabNamed(page, "Consumer", "Two").click();

      await expect.poll(state).toMatchObject({ selected: "Two", shown: ["Two panel"] });

      await page.keyboard.press("ArrowRight");

      await expect.poll(state).toMatchObject({ selected: "One", shown: ["One panel"] });
      expect(problems).toEqual([]);
    });
  });
});
