import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import * as fc from "fast-check";
import { createServer, loadConfigFromFile, type Plugin } from "vite-plus";
import { describe, expect, test } from "vite-plus/test";
import { compiledSourcesOf, libraryLayout } from "#/scripts/dist-specifiers.ts";
import { repositoryRoot, unique } from "#/scripts/repository.ts";
import {
  assertBuiltFromItsSources,
  type BuildRecipe,
  buildWithASourceDigest,
  buildInputsOf,
  builtFromItsSources,
  digestOf,
  librariesConsumedBy,
  linkedStylesOf,
  sourceDigestFile,
  staleBuild,
} from "#/scripts/source-digest.ts";
import { insideOf } from "#/scripts/subpath.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { libraryPackages } from "#/tests/support/workspace.ts";
import storybookConfig from "#/apps/storybook/.storybook/main.ts";

const consumedLibraries = unique(
  ["apps/playground", "apps/storybook"].flatMap((app) =>
    librariesConsumedBy(join(repositoryRoot, app)),
  ),
);
const pluginName = builtFromItsSources([]).name;
const rebuild = /run `vp run -r build`/i;
const changedWithin = 20_000;

const library = {
  "lib/package.json": JSON.stringify({
    name: "lib",
    type: "module",
    imports: { "#/*": "./*" },
    devDependencies: { dep: "1.0.0" },
  }),
  "lib/node_modules/dep/package.json": JSON.stringify({ name: "dep", version: "1.0.0" }),
  "lib/build.mjs": 'import { helper } from "./helper.mjs";\nimport "#/tools/more.mjs";\n',
  "lib/helper.mjs": "export const helper = 1;\n",
  "lib/tools/more.mjs": "export {};\n",
  "lib/src/a.ts": "export const a = 1;\n",
  "lib/src/nested/b.ts": "export const b = 2;\n",
};

function recipeIn(root: string): BuildRecipe {
  return {
    layout: libraryLayout(join(root, "lib"), { ".ts": ".js" }),
    buildScript: join(root, "lib/build.mjs"),
  };
}

async function built(recipe: BuildRecipe): Promise<void> {
  await buildWithASourceDigest(recipe, async () => {
    mkdirSync(recipe.layout.outputDirectory, { recursive: true });
    writeFileSync(join(recipe.layout.outputDirectory, "a.js"), "export const a = 1;\n");
  });
}

function handlerOf(
  hook: Plugin["buildStart"] | Plugin["load"] | Plugin["configResolved"],
): (...args: unknown[]) => unknown {
  const handler: unknown = typeof hook === "function" ? hook : hook?.handler;
  return (...args) =>
    typeof handler === "function"
      ? Reflect.apply(handler, { addWatchFile: () => undefined }, args)
      : undefined;
}

function namesOf(plugins: unknown): unknown[] {
  return [plugins]
    .flat(Infinity)
    .map((plugin: unknown) =>
      typeof plugin === "object" && plugin !== null ? Reflect.get(plugin, "name") : undefined,
    );
}

test.each(libraryPackages.map(({ path, directory }) => [dirname(path), directory]))(
  "%s holds the digest its build wrote of every input it reads",
  (_, packageRoot) => {
    expect(() => assertBuiltFromItsSources(packageRoot)).not.toThrow();
  },
);

test("an app's plugin checks the libraries in packages/ that its manifest depends on, and no other library or app", async () => {
  const dependencies = { used: "workspace:*", shell: "workspace:*", "solid-js": "catalog:" };
  await inTemporaryTree(
    {
      "apps/shop/package.json": JSON.stringify({ dependencies }),
      "apps/shell/package.json": "{}",
      "packages/used/package.json": "{}",
      "packages/unused/package.json": "{}",
    },
    (root) => {
      const modules = join(root, "apps/shop/node_modules");
      mkdirSync(modules);
      symlinkSync(join(root, "packages/used"), join(modules, "used"));
      symlinkSync(join(root, "apps/shell"), join(modules, "shell"));

      expect(librariesConsumedBy(join(root, "apps/shop"))).toEqual([
        realpathSync(join(root, "packages/used")),
      ]);
    },
  );
});

test("the digest changes with a module that the build script runs, and not with one that it reads only a type from", async () => {
  await inTemporaryTree(
    {
      ...library,
      "lib/helper.mjs": 'export { run } from "./tools/run.ts";\n',
      "lib/tools/run.ts":
        'import type { Shape } from "./shape.ts";\nexport const run: Shape = 1;\n',
      "lib/tools/shape.ts": "export type Shape = number;\n",
    },
    (root) => {
      const before = digestOf(recipeIn(root));
      appendFileSync(join(root, "lib/tools/shape.ts"), "\n");
      expect(digestOf(recipeIn(root))).toBe(before);
      appendFileSync(join(root, "lib/tools/run.ts"), "\n");
      expect(digestOf(recipeIn(root))).not.toBe(before);
    },
  );
});

test("the digest changes with a StyleX module of a workspace library the manifest names as a peer, and with no other source of it", async () => {
  await inTemporaryTree(
    {
      ...library,
      "lib/package.json": JSON.stringify({
        name: "lib",
        type: "module",
        imports: { "#/*": "./*" },
        peerDependencies: { peer: "workspace:*" },
      }),
      "peer/src/tokens.stylex.ts": "export const tokens = 1;\n",
      "peer/src/other.ts": "export const other = 1;\n",
    },
    (root) => {
      symlinkSync(join(root, "peer"), join(root, "lib/node_modules/peer"));
      const before = digestOf(recipeIn(root));
      appendFileSync(join(root, "peer/src/other.ts"), "\n");
      expect(digestOf(recipeIn(root))).toBe(before);
      appendFileSync(join(root, "peer/src/tokens.stylex.ts"), "\n");
      expect(digestOf(recipeIn(root))).not.toBe(before);
    },
  );
});

test("the digest changes with a compiled source's content and path, an added source, a file the build script imports, the manifest and an installed dependency's version, and with no file the build does not compile", async () => {
  await inTemporaryTree(library, (root) => {
    const recipe = recipeIn(root);
    const lib = join(root, "lib");
    const digests = [digestOf(recipe)];
    const changes: (() => void)[] = [
      () => writeFileSync(join(lib, "src/a.ts"), "export const a = 2;\n"),
      () => renameSync(join(lib, "src/nested/b.ts"), join(lib, "src/nested/c.ts")),
      () => writeFileSync(join(lib, "src/d.ts"), ""),
      () => appendFileSync(join(lib, "helper.mjs"), "\n"),
      () => appendFileSync(join(lib, "tools/more.mjs"), "\n"),
      () => appendFileSync(join(lib, "package.json"), "\n"),
      () =>
        writeFileSync(
          join(lib, "node_modules/dep/package.json"),
          JSON.stringify({ name: "dep", version: "1.0.1" }),
        ),
    ];
    for (const change of changes) {
      change();
      digests.push(digestOf(recipe));
    }
    expect(new Set(digests).size).toBe(digests.length);
    writeFileSync(join(lib, "src/notes.md"), "not compiled\n");
    expect(digestOf(recipe)).toBe(digests.at(-1));
  });
});

test("a symbolic link among the sources is refused rather than followed", async () => {
  await inTemporaryTree(library, (root) => {
    symlinkSync(join(root, "lib/helper.mjs"), join(root, "lib/src/linked.ts"));
    expect(() => digestOf(recipeIn(root))).toThrow(/symbolic link/);
  });
});

test("a build whose sources change while it runs fails and writes no digest", async () => {
  await inTemporaryTree(library, async (root) => {
    const recipe = recipeIn(root);
    await expect(
      buildWithASourceDigest(recipe, async () => {
        mkdirSync(recipe.layout.outputDirectory, { recursive: true });
        writeFileSync(join(root, "lib/src/a.ts"), "export const a = 3;\n");
      }),
    ).rejects.toThrow(/sources changed during the build/);
    expect(() => assertBuiltFromItsSources(join(root, "lib"))).toThrow(
      new RegExp(`holds no ${sourceDigestFile}`),
    );
  });
});

test("a dist with no digest, or one of other inputs, is refused with the command that rebuilds it, and one built from them is taken", async () => {
  await inTemporaryTree(library, async (root) => {
    const lib = join(root, "lib");
    mkdirSync(join(lib, "dist"));
    expect(() => assertBuiltFromItsSources(lib)).toThrow(rebuild);
    await built(recipeIn(root));
    expect(() => assertBuiltFromItsSources(lib)).not.toThrow();
    const recorded: { digest?: unknown } = JSON.parse(
      readFileSync(join(lib, "dist", sourceDigestFile), "utf8"),
    );
    expect(recorded.digest).toBe(digestOf(recipeIn(root)));
    appendFileSync(join(lib, "helper.mjs"), "\n");
    expect(() => assertBuiltFromItsSources(lib)).toThrow(staleBuild);
    expect(() => assertBuiltFromItsSources(lib)).toThrow(rebuild);
  });
});

test("the plugin refuses a stale dist when a build starts, in a project whose config has no test block too, and when a module of the dist loads, and takes a fresh one", async () => {
  await inTemporaryTree(library, async (root) => {
    const lib = join(root, "lib");
    await built(recipeIn(root));
    expect(() => handlerOf(builtFromItsSources([lib]).buildStart)()).not.toThrow();
    appendFileSync(join(lib, "src/a.ts"), "\n");
    expect(() => handlerOf(builtFromItsSources([lib]).buildStart)()).toThrow(staleBuild);
    const inAProjectWithNoTestBlock = builtFromItsSources([lib]);
    handlerOf(inAProjectWithNoTestBlock.configResolved)({ build: {} });
    expect(() => handlerOf(inAProjectWithNoTestBlock.buildStart)()).toThrow(staleBuild);
    const load = handlerOf(builtFromItsSources([lib]).load);
    expect(() => load(join(lib, "src/a.ts"))).not.toThrow();
    expect(() => load(join(lib, "dist/a.js"))).toThrow(staleBuild);
  });
});

test(
  "in a Vitest project, whose global setup builds the libraries only after its server starts, the plugin leaves a stale dist to the first load of one of its modules",
  { tags: ["rule:build-library-app-consumes"] },
  async () => {
    await inTemporaryTree(library, async (root) => {
      const lib = join(root, "lib");
      await built(recipeIn(root));
      appendFileSync(join(lib, "src/a.ts"), "\n");
      const plugin = builtFromItsSources([lib]);
      handlerOf(plugin.configResolved)({ test: {} });
      expect(() => handlerOf(plugin.buildStart)()).not.toThrow();
      expect(() => handlerOf(plugin.load)(join(lib, "dist/a.js"))).toThrow(staleBuild);
    });
  },
);

test("a running server that serves the dist refuses it once a source changes, until the library is built again", async () => {
  await inTemporaryTree(library, async (root) => {
    const lib = join(root, "lib");
    await built(recipeIn(root));
    const server = await createServer({
      root: lib,
      configFile: false,
      logLevel: "silent",
      plugins: [builtFromItsSources([lib])],
      server: { middlewareMode: true, hmr: false },
    });
    const served = () =>
      server.transformRequest("/dist/a.js").then(
        () => "served",
        (error: unknown) => String(error),
      );
    try {
      expect(await served()).toBe("served");
      writeFileSync(join(lib, "src/a.ts"), "export const a = 4;\n");
      await expect.poll(served, { timeout: changedWithin }).toMatch(staleBuild);
      await built(recipeIn(root));
      await expect.poll(served, { timeout: changedWithin }).toBe("served");
    } finally {
      await server.close();
    }
  });
});

test("Storybook, for its server, its static build and its stories projects, and the playground, for its server and its build, use the plugin", async () => {
  const { viteFinal } = storybookConfig;
  const storybook: unknown =
    viteFinal === undefined ? undefined : await Reflect.apply(viteFinal, storybookConfig, [{}, {}]);
  expect(
    namesOf(
      typeof storybook === "object" && storybook !== null ? Reflect.get(storybook, "plugins") : [],
    ),
  ).toContain(pluginName);
  for (const command of ["serve", "build"] as const) {
    const loaded = await loadConfigFromFile(
      { command, mode: "production" },
      join(repositoryRoot, "apps/playground/vite.config.ts"),
    );
    expect(namesOf(loaded?.config.plugins), command).toContain(pluginName);
  }
});

type CopiedLibrary = {
  readonly packageRoot: string;
  readonly recipe: BuildRecipe;
  readonly inputs: readonly string[];
  readonly digest: string;
  readonly digestFile: string;
};

function copyInto(root: string, file: string): string {
  const copy = join(root, relative(repositoryRoot, file));
  mkdirSync(dirname(copy), { recursive: true });
  copyFileSync(file, copy);
  return copy;
}

type Recorded = {
  readonly outputExtensions: Readonly<Record<string, string>>;
  readonly buildScript: string;
};

function recordedOf(packageRoot: string): Recorded {
  return JSON.parse(readFileSync(join(packageRoot, "dist", sourceDigestFile), "utf8"));
}

function inputsOf(packageRoot: string): string[] {
  const { outputExtensions, buildScript } = recordedOf(packageRoot);
  const layout = libraryLayout(packageRoot, outputExtensions);
  return unique([
    ...buildInputsOf(join(packageRoot, buildScript)),
    ...linkedStylesOf(packageRoot),
    ...compiledSourcesOf(layout).map((name) => join(layout.sourceDirectory, name)),
    join(packageRoot, "package.json"),
  ]);
}

function copiedLibrary(root: string, packageRoot: string): CopiedLibrary {
  const recorded = recordedOf(packageRoot);
  const layout = libraryLayout(packageRoot, recorded.outputExtensions);
  const buildScript = join(packageRoot, recorded.buildScript);
  const manifest = join(packageRoot, "package.json");
  const { dependencies = {}, devDependencies = {} } = JSON.parse(readFileSync(manifest, "utf8"));
  const installed = Object.keys({ ...dependencies, ...devDependencies })
    .map((name) => join(packageRoot, "node_modules", name, "package.json"))
    .filter((file) => existsSync(file));
  copyInto(root, join(repositoryRoot, "package.json"));
  const otherManifests = consumedLibraries.map((directory) => join(directory, "package.json"));
  for (const file of [...installed, ...otherManifests]) copyInto(root, file);
  const inputs = inputsOf(packageRoot).map((file) => copyInto(root, file));
  const copiedRoot = join(root, relative(repositoryRoot, packageRoot));
  return {
    packageRoot: copiedRoot,
    recipe: {
      layout: libraryLayout(copiedRoot, recorded.outputExtensions),
      buildScript: join(copiedRoot, recorded.buildScript),
    },
    inputs,
    digest: digestOf({ layout, buildScript }),
    digestFile: copyInto(root, join(packageRoot, "dist", sourceDigestFile)),
  };
}

const someBytes = fc.uint8Array({ minLength: 1, maxLength: 64 });
const aName = fc.stringMatching(/^[a-z][a-z0-9-]{0,11}$/);

const inputsTriedInOneTest = 100;

const inputsReadBy = new Map(
  consumedLibraries.map((packageRoot) => [packageRoot, new Set(inputsOf(packageRoot))]),
);
const everyInput = unique([...inputsReadBy.values()].flatMap((inputs) => [...inputs]));

function librariesToTryIn(file: string): string[] {
  const readers = consumedLibraries.filter((root) => inputsReadBy.get(root)?.has(file));
  const own = readers.filter((packageRoot) => insideOf(packageRoot, file));
  const others = readers.filter((packageRoot) => !insideOf(packageRoot, file));
  return [...own, ...others.slice(0, 1)];
}

const triedTogether = consumedLibraries.flatMap((packageRoot) => {
  const inputs = everyInput.filter((file) => librariesToTryIn(file).includes(packageRoot));
  return Array.from({ length: Math.ceil(inputs.length / inputsTriedInOneTest) }, (_, at) => ({
    packageRoot,
    name: relative(repositoryRoot, packageRoot),
    from: at * inputsTriedInOneTest + 1,
    inputs: inputs.slice(at * inputsTriedInOneTest, (at + 1) * inputsTriedInOneTest),
  }));
});

test("every input that a library reads is tried", () => {
  expect(unique(triedTogether.flatMap(({ inputs }) => inputs)).sort()).toEqual(
    [...everyInput].sort(),
  );
});

test.each(triedTogether)(
  "appending a byte to any one of the inputs tried in $name, from number $from on, changes its digest",
  async ({ packageRoot, inputs }) => {
    await inTemporaryTree({}, (root) => {
      const library = copiedLibrary(root, packageRoot);
      const unchanged = inputs.filter((input) => {
        const file = join(root, relative(repositoryRoot, input));
        const before = readFileSync(file);
        appendFileSync(file, "\n");
        const changed = digestOf(library.recipe) !== library.digest;
        writeFileSync(file, before);
        return !changed;
      });
      expect(unchanged).toEqual([]);
      expect(digestOf(library.recipe)).toBe(library.digest);
    });
  },
);

describe.each(
  consumedLibraries.map((packageRoot) => [relative(repositoryRoot, packageRoot), packageRoot]),
)("the digest of %s", (_, packageRoot) => {
  test("of a copy of every input it reads is the digest of the library itself", async () => {
    await inTemporaryTree({}, (root) => {
      const library = copiedLibrary(root, packageRoot);
      expect(digestOf(library.recipe)).toBe(library.digest);
    });
  });

  test("changes for any generated bytes added to any input it reads, or any generated field added to its manifest, and not for any generated file it does not read", async (context) => {
    await inTemporaryTree({}, async (root) => {
      const library = copiedLibrary(root, packageRoot);
      const places = [
        join(library.packageRoot, "src"),
        library.packageRoot,
        join(root, "scripts"),
        join(library.packageRoot, "node_modules", "unlisted-package"),
      ];
      await assertProperty(
        context,
        fc.property(
          fc.nat({ max: library.inputs.length - 1 }),
          someBytes,
          fc.nat({ max: places.length - 1 }),
          aName,
          fc.constantFrom(".md", ".json", ".txt", ".d.cts"),
          someBytes,
          (at, added, place, name, extension, content) => {
            const input = library.inputs[at];
            const before = readFileSync(input);
            if (input.endsWith("package.json")) {
              const manifest = { ...JSON.parse(before.toString()), [name]: [...added] };
              writeFileSync(input, JSON.stringify(manifest));
            } else {
              appendFileSync(input, added);
            }
            let afterAnInput: string;
            try {
              afterAnInput = digestOf(library.recipe);
            } finally {
              writeFileSync(input, before);
            }
            const unrelated = join(places[place], `${name}${extension}`);
            fc.pre(!existsSync(unrelated));
            mkdirSync(dirname(unrelated), { recursive: true });
            writeFileSync(unrelated, content);
            let afterAnUnrelatedFile: string;
            try {
              afterAnUnrelatedFile = digestOf(library.recipe);
            } finally {
              rmSync(unrelated);
            }
            expect(afterAnInput).not.toBe(library.digest);
            expect(afterAnUnrelatedFile).toBe(library.digest);
          },
        ),
      );
    });
  });

  test("held in a digest file that is truncated, malformed or of another shape, is refused with the command that rebuilds it", async (context) => {
    await inTemporaryTree({}, async (root) => {
      const library = copiedLibrary(root, packageRoot);
      const written = readFileSync(library.digestFile, "utf8");
      expect(() => assertBuiltFromItsSources(library.packageRoot)).not.toThrow();
      const recorded = JSON.parse(written);
      const json = written.trimEnd();
      const malformed = fc.oneof(
        fc.nat({ max: json.length - 1 }).map((length) => json.slice(0, length)),
        fc.string(),
        fc.jsonValue().map((value) => JSON.stringify(value)),
        fc
          .record(
            {
              outputExtensions: fc.oneof(
                fc.constant(recorded.outputExtensions),
                fc.dictionary(fc.string(), fc.jsonValue()),
              ),
              buildScript: fc.oneof(fc.constant(recorded.buildScript), fc.string(), fc.jsonValue()),
              digest: fc.oneof(fc.string(), fc.jsonValue()),
            },
            { requiredKeys: [] },
          )
          .map((value) => JSON.stringify(value)),
      );
      await assertProperty(
        context,
        fc.property(malformed, (text) => {
          writeFileSync(library.digestFile, text);
          expect(() => assertBuiltFromItsSources(library.packageRoot)).toThrow(rebuild);
        }),
      );
      writeFileSync(library.digestFile, written);
      expect(() => assertBuiltFromItsSources(library.packageRoot)).not.toThrow();
    });
  });
});
