import { existsSync, globSync, readFileSync } from "node:fs";
import { join, matchesGlob, relative, resolve } from "node:path";
import { expect, test } from "vite-plus/test";
import e2eConfig from "#/e2e.config.ts";
import devE2eConfig from "#/e2e.dev.config.ts";
import storybookE2eConfig from "#/e2e.storybook.config.ts";
import stylexE2eConfig from "#/e2e.stylex.config.ts";
import { copyScript } from "#/scripts/agent-kit.ts";
import { unusedFilesIn } from "#/scripts/fallow-audit.ts";
import { pnpmSettings } from "#/scripts/pnpm-settings.ts";
import { exportsOf, parse, ts } from "#/scripts/syntax.ts";
import { allProjectSettings } from "#/tests/support/run-settings.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";
import config from "#/vite.config.ts";

type FallowConfig = {
  entry?: string[];
  supportEntry?: string[];
  resolve?: { conditions?: string[] };
  ignoreFindings?: string[];
  ignoreExports?: { file: string; exports: string[] }[];
  ignoreDependencyOverrides?: { package: string }[];
};

const configFile = ".fallowrc.json";
const hooksDirectory = ".vite-hooks/";
const removedByPnpm = "-";
const defaultExportRule = "import/no-default-export";
const scriptExtension = /\.[cm]?[jt]sx?$/;
const envAssignment = /^[A-Za-z_]\w*=/;
const shellPrefixes = new Set(["exec", "!", "then", "else", "do"]);
const nodeInlineCodeFlags = ["-e", "--eval", "-p", "--print"] as const;
const nodePreloadFlags = ["--import", "--loader", "-r", "--require"] as const;
const nodeOtherValueFlags = new Set([
  "-C",
  "--conditions",
  "--env-file",
  "--env-file-if-exists",
  "--input-type",
]);
const shellCommentOrQuote = /"[^"]*"|'[^']*'|(^|[\s;|&])#.*$/g;
const globCharacters = /[*?[{]/;
const e2eTestGlobs = [e2eConfig, devE2eConfig, storybookE2eConfig, stylexE2eConfig].map(
  ({ tests }) => tests,
);

function commandsOf(line: string): string[][] {
  const token = /"([^"]*)"|'([^']*)'|(&&|\|\||[|;&])|(\s+)|([^\s"'|;&]+|["'])/g;
  const commands: string[][] = [[]];
  let word: string | undefined;
  const endWord = () => {
    if (word !== undefined) commands.at(-1)?.push(word);
    word = undefined;
  };
  for (const [, double, single, separator, space, bare] of line.matchAll(token)) {
    if (separator !== undefined) {
      endWord();
      commands.push([]);
    } else if (space !== undefined) endWord();
    else word = (word ?? "") + (double ?? single ?? bare ?? "");
  }
  endWord();
  return commands.filter((command) => command.length > 0);
}

const fallowConfig: FallowConfig = JSON.parse(
  readFileSync(join(repositoryRoot, configFile), "utf8"),
);

function matchesFlag(token: string, flags: readonly string[]): boolean {
  return flags.some((flag) => token === flag || token.startsWith(`${flag}=`));
}

type NodeOptionStep = { next: number | "stop"; script?: string };

function stepNodeOption(words: readonly string[], at: number): NodeOptionStep {
  const token = words[at];
  if (token === "--") return { next: "stop", script: words[at + 1] };
  if (matchesFlag(token, nodeInlineCodeFlags)) return { next: "stop" };
  if (matchesFlag(token, nodePreloadFlags)) {
    const equals = token.indexOf("=");
    return equals === -1
      ? { next: at + 2, script: words[at + 1] }
      : { next: at + 1, script: token.slice(equals + 1) };
  }
  if (nodeOtherValueFlags.has(token)) return { next: at + 2 };
  if (!token.startsWith("-")) return { next: "stop", script: token };
  return { next: at + 1 };
}

function nodeScriptsIn(words: readonly string[]): string[] {
  const commandAt = words.findIndex(
    (word) => !envAssignment.test(word) && !shellPrefixes.has(word),
  );
  if (commandAt === -1 || words[commandAt] !== "node") return [];
  const scripts: string[] = [];
  let at = commandAt + 1;
  while (at < words.length) {
    const { next, script } = stepNodeOption(words, at);
    if (script !== undefined) scripts.push(script);
    if (next === "stop") break;
    at = next;
  }
  return scripts;
}

function scriptsRunByNodeIn(source: string): string[] {
  return source
    .replaceAll("\\\n", " ")
    .split("\n")
    .map((line) =>
      line
        .replace(shellCommentOrQuote, (match, before: string | undefined) =>
          before === undefined ? match : before,
        )
        .trim(),
    )
    .filter((line) => line !== "")
    .flatMap(commandsOf)
    .flatMap(nodeScriptsIn)
    .filter((script) => scriptExtension.test(script))
    .map((script) => relative(repositoryRoot, resolve(repositoryRoot, script)));
}

function runByTheHooks(hooks: readonly string[]): string[] {
  return hooks.flatMap((hook) =>
    scriptsRunByNodeIn(readFileSync(join(repositoryRoot, hook), "utf8")),
  );
}

function matchesAny(file: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => matchesGlob(file, pattern));
}

function isDeclaration(statement: ts.Statement): boolean {
  return (
    ts.isImportDeclaration(statement) ||
    ts.isExportDeclaration(statement) ||
    ts.isFunctionDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement) ||
    ts.isModuleDeclaration(statement) ||
    ts.isVariableStatement(statement)
  );
}

function runsWhenLoaded(file: string): boolean {
  return !parse(join(repositoryRoot, file)).statements.every(isDeclaration);
}

function isBesideItsModel(file: string): boolean {
  return existsSync(join(repositoryRoot, file.replace(/\.(chart|view)\.ts$/, ".tla")));
}

function isRuleOff(rule: unknown): boolean {
  const severity = Array.isArray(rule) ? rule[0] : rule;
  return severity === "off" || severity === 0;
}

function defaultExportFiles(): string[] {
  return (config.lint?.overrides ?? []).flatMap(({ files, rules }) =>
    isRuleOff(rules?.[defaultExportRule]) ? files : [],
  );
}

test("scriptsRunByNodeIn finds scripts run with node across hook forms and ignores comments and inline evals", () => {
  const hook = [
    "# node scripts/commented.ts",
    "FOO=a#b node ./scripts/env-hash.ts # node scripts/inline-comment.ts",
    '[ $# -gt 0 ] && exec node --conditions node --import ./scripts/preload.mjs "scripts/main.ts"',
    "if true; then node --require=scripts/req.cjs -- scripts/after-dash.tsx; fi",
    'node -e "1" scripts/ignored-eval.ts && node --eval="1" scripts/ignored-eq.ts',
    "node \\",
    "  scripts/continued.mts",
  ].join("\n");

  expect(scriptsRunByNodeIn(hook)).toEqual([
    "scripts/env-hash.ts",
    "scripts/preload.mjs",
    "scripts/main.ts",
    "scripts/req.cjs",
    "scripts/after-dash.tsx",
    "scripts/continued.mts",
  ]);
});

test("a hook command line splits at a separator written alone or glued to a word, a quoted separator stays a word, and a quoted part of a word stays in that word", () => {
  expect(commandsOf('vp test -t ";" a.test.ts')).toEqual([["vp", "test", "-t", ";", "a.test.ts"]]);
  expect(commandsOf("vp test a.test.ts&&echo done|tee out.txt; ls")).toEqual([
    ["vp", "test", "a.test.ts"],
    ["echo", "done"],
    ["tee", "out.txt"],
    ["ls"],
  ]);
  expect(commandsOf("npx tla-ts 'models/My Tabs.tla' || true")).toEqual([
    ["npx", "tla-ts", "models/My Tabs.tla"],
    ["true"],
  ]);
  expect(commandsOf(`vp run e2e run a.e2e.ts --grep="two words" --grep='a;b' -t"x y"z`)).toEqual([
    ["vp", "run", "e2e", "run", "a.e2e.ts", "--grep=two words", "--grep=a;b", "-tx yz"],
  ]);
  expect(commandsOf(`echo don't`)).toEqual([["echo", "don't"]]);
});

test(`every entry and supportEntry pattern of ${configFile} matches a tracked file, every file ignoreExports names is tracked, every ignoreExports name is exported by its file, and every ignoreFindings pattern matches a tracked file`, () => {
  const allTracked = trackedFiles();
  const tracked = new Set(allTracked);
  const entryPatterns = [...(fallowConfig.entry ?? []), ...(fallowConfig.supportEntry ?? [])];
  const unmatchedEntries = entryPatterns.filter(
    (pattern) => !allTracked.some((file) => matchesGlob(file, pattern)),
  );
  const listed = (fallowConfig.ignoreExports ?? []).map(({ file }) => file);
  const exportProblems = (fallowConfig.ignoreExports ?? []).flatMap(({ file, exports }) => {
    if (!tracked.has(file)) return [];
    const { functions, types, others } = exportsOf(parse(join(repositoryRoot, file)));
    const exported = [...functions, ...types, ...others];
    return exports
      .filter((name) => !exported.includes(name))
      .map((name) => `${configFile}: ignoreExports names ${name}, which ${file} does not export.`);
  });
  const findingPatterns = fallowConfig.ignoreFindings ?? [];
  const unmatchedFindings = findingPatterns.filter(
    (pattern) => !allTracked.some((file) => matchesGlob(file, pattern)),
  );

  expect(entryPatterns.length).toBeGreaterThan(0);
  expect(unmatchedEntries).toEqual([]);
  expect(listed.filter((file) => !tracked.has(file))).toEqual([]);
  expect(exportProblems).toEqual([]);
  expect(unmatchedFindings).toEqual([]);
});

test(`${configFile} ignores exactly the overrides that pnpm-workspace.yaml sets to "${removedByPnpm}", which keep a package out of every install and so match none installed`, () => {
  const { overrides } = pnpmSettings();
  const removed = Object.keys(overrides).filter((name) => overrides[name] === removedByPnpm);
  const ignored = (fallowConfig.ignoreDependencyOverrides ?? []).map(({ package: name }) => name);

  expect(removed.length).toBeGreaterThan(0);
  expect(ignored.toSorted()).toEqual(removed.toSorted());
});

test(
  `supportEntry in ${configFile} holds the agent kit's copy script, every file outside node_modules/ that a test project of vp run verify names in globalSetup or setupFiles, every e2e test file the tests glob of e2e.config.ts takes, and every script scriptsRunByNodeIn finds in a tracked ${hooksDirectory}* hook`,
  { tags: ["rule:fallowrc-json-file-entry"] },
  () => {
    const settings = allProjectSettings(
      `whether supportEntry in ${configFile} holds every test project's globalSetup and setupFiles`,
    );
    const projectSetups = Object.values(settings)
      .flatMap(({ globalSetup, setupFiles }) => [...globalSetup, ...setupFiles])
      .filter((file) => !file.split("/").includes("node_modules"));
    const hooks = trackedFiles().filter((file) => file.startsWith(hooksDirectory));
    const e2eTests = globSync(e2eConfig.tests, { cwd: repositoryRoot });
    const named = new Set([...projectSetups, copyScript, ...e2eTests, ...runByTheHooks(hooks)]);
    const support = fallowConfig.supportEntry ?? [];

    expect(hooks.length).toBeGreaterThan(0);
    expect(named.size).toBeGreaterThan(0);
    expect(e2eTests.length).toBeGreaterThan(0);
    expect([...named].filter((file) => !matchesAny(file, support))).toEqual([]);
  },
);

test(
  `every tracked file a glob of supportEntry in ${configFile} matches is a script under scripts/ that runs when loaded, an e2e test file the tests glob of an e2e config takes, a chart or view beside its model in formal/, or a setup file a test project of vp run verify names, so a glob never makes a module an entry point and hides its unused exports`,
  { tags: ["rule:fallowrc-json-file-entry"] },
  () => {
    const settings = allProjectSettings(
      `whether each setup file a supportEntry glob of ${configFile} matches is named by a test project`,
    );
    const setups = new Set(
      Object.values(settings).flatMap(({ globalSetup, setupFiles }) => [
        ...globalSetup,
        ...setupFiles,
      ]),
    );
    const globs = (fallowConfig.supportEntry ?? []).filter((pattern) =>
      globCharacters.test(pattern),
    );
    const matched = trackedFiles().filter((file) => matchesAny(file, globs));
    const isExpected = (file: string) =>
      (file.startsWith("scripts/") && runsWhenLoaded(file)) ||
      matchesAny(file, e2eTestGlobs) ||
      (file.startsWith("formal/") && isBesideItsModel(file)) ||
      setups.has(file);
    const strays = matched
      .filter((file) => !isExpected(file))
      .map(
        (file) =>
          `${configFile}: a supportEntry glob makes ${file} an entry point, but it is no script that runs when loaded, no e2e test an e2e config takes, no chart or view beside its model and no setup file a test project names. Rename a module that other files import out of the glob, or list a file a tool loads by its path in supportEntry.`,
      );

    expect(globs.length).toBeGreaterThan(0);
    expect(matched.length).toBeGreaterThan(0);
    expect(strays).toEqual([]);
  },
);

test(`fallow reports no tracked file that an override in vite.config.ts turning ${defaultExportRule} off lists as unused, so each file a tool loads by convention is an entry point or imported`, () => {
  const patterns = defaultExportFiles();
  const loaded = trackedFiles().filter((file) =>
    patterns.some((pattern) => matchesGlob(file, pattern)),
  );
  const unused = new Set(unusedFilesIn(repositoryRoot));

  expect(patterns.length).toBeGreaterThan(0);
  expect(loaded.length).toBeGreaterThan(0);
  expect(loaded.filter((file) => unused.has(file))).toEqual([]);
});

test("the dead-code check reads each source condition the repository's type check reads, so it resolves a library whose dist is not built", () => {
  const { compilerOptions } = JSON.parse(
    readFileSync(join(repositoryRoot, "tsconfig.base.json"), "utf8"),
  ) as { compilerOptions: { customConditions: string[] } };
  const fallow = JSON.parse(readFileSync(join(repositoryRoot, configFile), "utf8")) as FallowConfig;

  expect(fallow.resolve?.conditions ?? []).toEqual(
    expect.arrayContaining(compilerOptions.customConditions),
  );
});
