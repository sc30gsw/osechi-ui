import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository.ts";
import {
  descendants,
  importsOf,
  isExported,
  modifierFlags,
  moduleSpecifierOf,
  parseAll,
  parseText,
  staticPropertyName,
  ts,
  unwrapped,
} from "#/scripts/syntax.ts";
import { scriptFiles, scriptFilesInDotDirectories } from "#/tests/support/workspace.ts";

const runners = new Set(["execFileSync", "execFile", "spawn", "spawnSync", "exec", "execSync"]);
const childProcess = new Set(["node:child_process", "child_process"]);
const packageManagerCommands = new Set(["pm", "why"]);
const publicModule = "scripts/package-manager.ts";
const internalModule = "scripts/package-manager.internal.ts";
const repositoryModule = "scripts/repository.ts";
const mayImportTheInternalModule = [publicModule, "tests/package-manager.test.ts"];
const publicArities: Readonly<Record<string, number>> = {
  askPackageManager: 2,
  installedVitePlusVersion: 0,
};
const allowedPublicReExports = new Set([
  "packageManagerConfigQuery",
  "pinnedPnpmOf",
  "VitePlusNotFound",
  "withoutPackageManagerEnv",
]);
const mayRunVp = /\bvp\b|vite-plus|installedVp|package-manager\.internal/;
const shellSeparators = /&&|\|\||[;&|\n]/;
const envAssignment = /^[A-Za-z_]\w*=\S*\s+/;
const vpAtSegmentStart = /^(?:["']?)(vp|\$\{\s*installedVp\s*\})(?:["']?)(?:\s+(\S+)|$)/;
const askInstead =
  "ask the package manager through askPackageManager in scripts/package-manager.ts, which checks the vp and the pnpm that answer";
const runTheLocalVp = "run the repository's own vp, installedVp in scripts/repository.ts";
const deepestResolution = 8;

type Bindings = {
  bindingsByScope: Map<ts.Node, Map<string, ts.Expression | undefined>>;
  runners: Map<string, string>;
  childProcessObjects: Set<string>;
  installedVp: Set<string>;
  repositoryObjects: Set<string>;
};

type Run = { program: ts.Expression | undefined; args: (ts.Expression | undefined)[] };

function recordBinding(
  bindingsByScope: Map<ts.Node, Map<string, ts.Expression | undefined>>,
  scope: ts.Node,
  name: string,
  value: ts.Expression | undefined,
): void {
  let bindings = bindingsByScope.get(scope);
  if (bindings === undefined) {
    bindings = new Map<string, ts.Expression | undefined>();
    bindingsByScope.set(scope, bindings);
  }
  bindings.set(name, value);
}

function moduleObjectNamesOf(imported: ReturnType<typeof importsOf>): Set<string> {
  return new Set(
    imported.flatMap(({ node }) => {
      const clause = node.importClause;
      const found: string[] = [];
      if (clause?.name !== undefined) found.push(clause.name.text);
      const bindings = clause?.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings)) found.push(bindings.name.text);
      return found;
    }),
  );
}

function declarationOf(binding: ts.Node): ts.Node {
  let node = binding;
  while (ts.isBindingElement(node)) node = node.parent.parent;
  return node;
}

function scopeOf(declaration: ts.Node): ts.Node {
  const holder = declaration.parent;
  if (!ts.isVariableDeclarationList(holder)) return holder;
  return ts.isVariableStatement(holder.parent) ? holder.parent.parent : holder.parent;
}

function constantValueOf(declaration: ts.Node): ts.Expression | undefined {
  return ts.isVariableDeclaration(declaration) &&
    ts.isIdentifier(declaration.name) &&
    ts.isVariableDeclarationList(declaration.parent) &&
    (declaration.parent.flags & ts.NodeFlags.Const) !== 0
    ? declaration.initializer
    : undefined;
}

function bindingsIn(source: ts.SourceFile, nodes: readonly ts.Node[], file: string): Bindings {
  const bindingsByScope = new Map<ts.Node, Map<string, ts.Expression | undefined>>();
  for (const node of nodes) {
    if (
      (ts.isVariableDeclaration(node) ||
        ts.isParameterDeclaration(node) ||
        ts.isBindingElement(node)) &&
      node.name !== undefined &&
      ts.isIdentifier(node.name)
    ) {
      const declaration = declarationOf(node);
      recordBinding(bindingsByScope, scopeOf(declaration), node.name.text, constantValueOf(node));
    }
  }
  const imports = importsOf(source);
  const imported = imports.filter(({ specifier }) => childProcess.has(specifier));
  const named = imported.flatMap(({ names }) =>
    names.map(({ imported: original, local }) => [local, original] as const),
  );
  const fromRepository = imports.filter(({ specifier }) =>
    resolvesTo(file, specifier, repositoryModule),
  );
  const installedVpAliases = fromRepository.flatMap(({ names }) =>
    names.filter(({ imported: original }) => original === "installedVp").map(({ local }) => local),
  );
  return {
    bindingsByScope,
    runners: new Map(named),
    childProcessObjects: moduleObjectNamesOf(imported),
    installedVp: new Set(["installedVp", ...installedVpAliases]),
    repositoryObjects: moduleObjectNamesOf(fromRepository),
  };
}

function bindingValueOf(
  bindings: Bindings,
  from: ts.Node,
  identifier: string,
): ts.Expression | undefined {
  for (let current: ts.Node | undefined = from; current !== undefined; current = current.parent) {
    const scope = bindings.bindingsByScope.get(current);
    if (scope?.has(identifier)) return scope.get(identifier);
  }
  return undefined;
}

function propertyValue(node: ts.Node, name: string): ts.Expression | undefined {
  if (staticPropertyName(node) !== name) return undefined;
  if (ts.isPropertyAssignment(node)) return node.initializer;
  if (ts.isShorthandPropertyAssignment(node) && ts.isIdentifier(node.name)) return node.name;
  return undefined;
}

function propertyOfObject(
  object: ts.ObjectLiteralExpression,
  name: string,
): ts.Expression | undefined {
  for (const property of object.properties) {
    const value = propertyValue(property, name);
    if (value !== undefined) return value;
  }
  return undefined;
}

function resolved(bindings: Bindings, expression: ts.Expression, depth = 0): ts.Expression {
  const bare = unwrapped(expression);
  if (depth > deepestResolution) return bare;
  if (ts.isIdentifier(bare)) {
    const initializer = bindingValueOf(bindings, bare, bare.text);
    return initializer === undefined ? bare : resolved(bindings, initializer, depth + 1);
  }
  if (ts.isPropertyAccessExpression(bare)) {
    const target = resolved(bindings, bare.expression, depth + 1);
    if (ts.isObjectLiteralExpression(target)) {
      const value = propertyOfObject(target, bare.name.text);
      if (value !== undefined) return resolved(bindings, value, depth + 1);
    }
  }
  return bare;
}

function runnerOf(bindings: Bindings, call: ts.CallExpression): string | undefined {
  const callee = resolved(bindings, call.expression);
  if (ts.isIdentifier(callee)) {
    const original = bindings.runners.get(callee.text);
    return original !== undefined && runners.has(original) ? original : undefined;
  }
  if (ts.isPropertyAccessExpression(callee)) {
    const receiver = resolved(bindings, callee.expression);
    if (
      ts.isIdentifier(receiver) &&
      bindings.childProcessObjects.has(receiver.text) &&
      runners.has(callee.name.text)
    ) {
      return callee.name.text;
    }
  }
  return undefined;
}

function textOf(bindings: Bindings, expression: ts.Expression | undefined): string | undefined {
  if (expression === undefined) return undefined;
  const value = resolved(bindings, expression);
  return ts.isStringLiteralLikeNode(value) ? value.text : undefined;
}

function elementsOf(
  bindings: Bindings,
  expression: ts.Expression | undefined,
  depth = 0,
): ts.Expression[] {
  if (expression === undefined || depth > deepestResolution) return [];
  const list = resolved(bindings, expression);
  if (!ts.isArrayLiteralExpression(list)) return [];
  return list.elements.flatMap((element) =>
    ts.isSpreadElement(element) ? elementsOf(bindings, element.expression, depth + 1) : [element],
  );
}

function isExecPath(bindings: Bindings, expression: ts.Expression | undefined): boolean {
  if (expression === undefined) return false;
  const value = resolved(bindings, expression);
  return (
    ts.isPropertyAccessExpression(value) &&
    ts.isIdentifier(value.expression) &&
    value.expression.text === "process" &&
    value.name.text === "execPath"
  );
}

function isVitePlusBin(bindings: Bindings, expression: ts.Expression | undefined): boolean {
  if (expression === undefined) return false;
  const text = resolved(bindings, expression).getText();
  return text.includes("vite-plus") && text.includes("bin");
}

function isInstalledVp(bindings: Bindings, expression: ts.Expression): boolean {
  const value = resolved(bindings, expression);
  if (ts.isIdentifier(value)) return bindings.installedVp.has(value.text);
  if (!ts.isPropertyAccessExpression(value) || value.name.text !== "installedVp") return false;
  const receiver = resolved(bindings, value.expression);
  return ts.isIdentifier(receiver) && bindings.repositoryObjects.has(receiver.text);
}

function problemOf(bindings: Bindings, run: Run): string | undefined {
  const [first, second] = run.args;
  const program = run.program === undefined ? undefined : resolved(bindings, run.program);
  const local = program !== undefined && isInstalledVp(bindings, program);
  const onPath = textOf(bindings, program) === "vp";
  const copy = isExecPath(bindings, program) && isVitePlusBin(bindings, first);
  const command = textOf(bindings, copy ? second : first);
  if ((local || onPath || copy) && command !== undefined && packageManagerCommands.has(command)) {
    return `runs vp ${command} itself; ${askInstead}`;
  }
  if (onPath) return `runs vp from PATH; ${runTheLocalVp}`;
  if (copy) return `runs the vite-plus bin through process.execPath; ${runTheLocalVp}`;
  return undefined;
}

function shellPieceOf(bindings: Bindings, expression: ts.Expression, depth: number): string {
  if (isInstalledVp(bindings, expression)) return "${installedVp}";
  return (
    shellTextOf(bindings, resolved(bindings, expression), depth + 1) ??
    `\${${expression.getText()}}`
  );
}

function shellTextOf(bindings: Bindings, value: ts.Expression, depth = 0): string | undefined {
  if (ts.isStringLiteralLikeNode(value)) return value.text;
  if (!ts.isTemplateExpression(value) || depth > deepestResolution) return undefined;
  return value.templateSpans.reduce(
    (text, span) => `${text}${shellPieceOf(bindings, span.expression, depth)}${span.literal.text}`,
    value.head.text,
  );
}

function shellProblemOf(
  bindings: Bindings,
  command: ts.Expression | undefined,
): string | undefined {
  if (command === undefined) return undefined;
  const text = shellTextOf(bindings, resolved(bindings, command));
  if (text === undefined) return undefined;
  for (const part of text.split(shellSeparators)) {
    let segment = part.trim();
    while (envAssignment.test(segment)) segment = segment.replace(envAssignment, "");
    const [, program, word] = vpAtSegmentStart.exec(segment) ?? [];
    if (program === undefined) continue;
    const subcommand = word?.replaceAll(/["']/g, "");
    if (subcommand !== undefined && packageManagerCommands.has(subcommand)) {
      return `runs vp ${subcommand} itself; ${askInstead}`;
    }
    if (program === "vp") return `runs vp from PATH; ${runTheLocalVp}`;
  }
  return undefined;
}

function runsIn(bindings: Bindings, node: ts.Node): { what: string; problem: string } | undefined {
  if (ts.isCallExpression(node)) {
    const runner = runnerOf(bindings, node);
    if (runner === undefined) return undefined;
    const [program, args] = node.arguments;
    const problem =
      runner === "exec" || runner === "execSync"
        ? shellProblemOf(bindings, program)
        : problemOf(bindings, { program, args: elementsOf(bindings, args) });
    return problem === undefined ? undefined : { what: runner, problem };
  }
  const command = propertyValue(node, "command");
  if (command !== undefined) {
    const [program, ...args] = elementsOf(bindings, command);
    const problem = problemOf(bindings, { program, args });
    return problem === undefined ? undefined : { what: "command", problem };
  }
  return undefined;
}

function resolvesTo(file: string, specifier: string, module: string): boolean {
  const normalized = specifier.startsWith("#/")
    ? posix.normalize(specifier.slice(2))
    : specifier.startsWith(".")
      ? posix.normalize(posix.join(posix.dirname(file.replaceAll("\\", "/")), specifier))
      : specifier;
  const stem = (path: string) => path.replace(/\.(?:mts|mjs|ts|js)$/, "");
  return stem(normalized) === stem(module);
}

function isDefaultExport(statement: ts.Statement): boolean {
  return (modifierFlags(statement) & ts.ModifierFlags.Default) !== 0;
}

function isPublicFunction(statement: ts.Statement): statement is ts.FunctionDeclaration {
  return (
    ts.isFunctionDeclaration(statement) &&
    isExported(statement) &&
    !isDefaultExport(statement) &&
    statement.name !== undefined &&
    Object.hasOwn(publicArities, statement.name.text)
  );
}

function arityProblemsIn(source: ts.SourceFile): string[] {
  return Object.entries(publicArities).flatMap(([name, expected]) => {
    const declarations = source.statements.filter(
      (statement): statement is ts.FunctionDeclaration =>
        isPublicFunction(statement) && statement.name?.text === name,
    );
    if (declarations.length === 0) {
      return [`must export function ${name} with ${expected} parameters.`];
    }
    const invalid = declarations.some(
      (declaration) =>
        declaration.parameters.length !== expected ||
        declaration.parameters.some((parameter) => parameter.dotDotDotToken !== undefined),
    );
    return invalid ? [`${name} must take exactly ${expected} parameters and nothing else.`] : [];
  });
}

function reExportProblemsOf(statement: ts.ExportDeclaration, file: string): string[] {
  const clause = statement.exportClause;
  if (clause === undefined || !ts.isNamedExports(clause)) {
    return ["must not wildcard-re-export from the public facade."];
  }
  const specifier = statement.moduleSpecifier;
  if (specifier === undefined) {
    return [
      `must not export without \`from\`; re-export with \`export { … } from\` or \`export type { … } from\` ${internalModule}.`,
    ];
  }
  if (!ts.isStringLiteralLikeNode(specifier) || !resolvesTo(file, specifier.text, internalModule)) {
    return [`must re-export only from ${internalModule}.`];
  }
  return clause.elements.flatMap((element) => {
    const original = (element.propertyName ?? element.name).text;
    if (!allowedPublicReExports.has(original)) {
      return [`must not re-export ${original} from the public facade.`];
    }
    return element.name.text === original
      ? []
      : [`must re-export ${original} under its own name, not ${element.name.text}.`];
  });
}

function facadeStatementProblemsOf(statement: ts.Statement, file: string): string[] {
  if (ts.isExportAssignment(statement) || isDefaultExport(statement)) {
    return ["must not export default or export = from the public facade."];
  }
  if (ts.isExportDeclaration(statement)) return reExportProblemsOf(statement, file);
  return isExported(statement) && !isPublicFunction(statement)
    ? ["exports a declaration beyond the public facade."]
    : [];
}

function publicFacadeProblemsIn(source: ts.SourceFile, file: string): string[] {
  return [
    ...arityProblemsIn(source),
    ...source.statements.flatMap((statement) => facadeStatementProblemsOf(statement, file)),
  ].map((problem) => `${file}: ${problem}`);
}

function packageManagerCallProblemsIn(source: ts.SourceFile, file: string): string[] {
  const nodes = descendants(source);
  const bindings = bindingsIn(source, nodes, file);
  const lineOf = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  const imports = mayImportTheInternalModule.includes(file)
    ? []
    : nodes.flatMap((node) => {
        const specifier = moduleSpecifierOf(node);
        return specifier !== undefined &&
          ts.isStringLiteralLikeNode(specifier) &&
          resolvesTo(file, specifier.text, internalModule)
          ? [
              `${file}:${lineOf(node)}: imports ${internalModule}; only ${mayImportTheInternalModule.join(" and ")} do, so every question to the package manager goes through askPackageManager.`,
            ]
          : [];
      });
  const runs = nodes.flatMap((node) => {
    const found = runsIn(bindings, node);
    return found === undefined ? [] : [`${file}:${lineOf(node)}: ${found.what} ${found.problem}.`];
  });
  const facade = file === publicModule ? publicFacadeProblemsIn(source, file) : [];
  return [...imports, ...runs, ...facade];
}

test(
  "no script or test asks the package manager itself or runs a vp but the repository's own: a question goes through askPackageManager, which alone imports the internal module, and every other run uses installedVp",
  { tags: ["rule:script-test-asks-package"] },
  () => {
    const files = [...scriptFiles, ...scriptFilesInDotDirectories].filter((file) =>
      mayRunVp.test(readFileSync(join(repositoryRoot, file), "utf8")),
    );

    expect(files).toEqual(
      expect.arrayContaining(["scripts/repository.ts", ...mayImportTheInternalModule]),
    );
    expect(
      parseAll(files.map((file) => join(repositoryRoot, file))).flatMap((source, index) =>
        packageManagerCallProblemsIn(source, files[index] ?? ""),
      ),
    ).toEqual([]);
  },
);

const imports =
  'import * as childProcess from "node:child_process";\nimport { exec, execFile, execFileSync, execSync, spawn, spawnSync } from "node:child_process";\n';
const bin = 'const bin = join(root, "node_modules/vite-plus/bin/vp");\n';

const refused: [what: string, code: string, problem: string][] = [
  [
    "installedVp asked why",
    'execFileSync(installedVp, ["why", name]);',
    "execFileSync runs vp why itself",
  ],
  ["vp on PATH asked pm pack", 'spawn("vp", ["pm", "pack"]);', "spawn runs vp pm itself"],
  [
    "a namespace import",
    'childProcess.spawnSync("vp", ["why"] as const);',
    "spawnSync runs vp why itself",
  ],
  ["template literals", "execFile(`vp`, [`pm`, `config`]);", "execFile runs vp pm itself"],
  [
    "the vite-plus bin through process.execPath",
    'execFileSync(process.execPath, [join(root, "node_modules/vite-plus/bin/vp"), "why"]);',
    "execFileSync runs vp why itself",
  ],
  [
    "the vite-plus bin held in a constant",
    `${bin}spawnSync(process.execPath, [bin, "pm", "pack"]);`,
    "spawnSync runs vp pm itself",
  ],
  ["a shell command", 'execSync("vp why solid-js");', "execSync runs vp why itself"],
  [
    "a shell command through installedVp",
    "exec(`${installedVp} pm pack`);",
    "exec runs vp pm itself",
  ],
  [
    "a quoted shell command through installedVp",
    'execSync(`"${installedVp}" why solid-js`);',
    "execSync runs vp why itself",
  ],
  [
    "arguments held in a constant",
    'const args = ["pm", "pack"];\nexecFileSync(installedVp, args);',
    "execFileSync runs vp pm itself",
  ],
  [
    "a runner imported under another name",
    'import { execFileSync as run } from "node:child_process";\nrun(installedVp, ["why"]);',
    "execFileSync runs vp why itself",
  ],
  [
    "a runner held in a constant",
    'const run = spawnSync;\nrun("vp", ["why"]);',
    "spawnSync runs vp why itself",
  ],
  [
    "installedVp held in a constant",
    'const local = installedVp;\nspawn(local, ["why"]);',
    "spawn runs vp why itself",
  ],
  [
    "a command array",
    'startServer({ command: [installedVp, "why", "solid-js"] });',
    "command runs vp why itself",
  ],
  [
    "a shorthand command property",
    'const command = [installedVp, "why"];\nstartServer({ command });',
    "command runs vp why itself",
  ],
  [
    "a string-keyed command property",
    'startServer({ "command": [installedVp, "why"] });',
    "command runs vp why itself",
  ],
  ["vp from PATH", 'spawn("vp", ["test"]);', "spawn runs vp from PATH"],
  ["a shell command that runs vp from PATH", 'execSync("vp test");', "execSync runs vp from PATH"],
  [
    "another command through the vite-plus bin",
    `${bin}execFileSync(process.execPath, [bin, "fmt"]);`,
    "execFileSync runs the vite-plus bin through process.execPath",
  ],
  [
    "the internal module",
    'import { askWith } from "#/scripts/package-manager.internal.ts";\naskWith(seam, ["why"], options);',
    `imports ${internalModule}`,
  ],
  [
    "a subpath import of the internal module with a dot segment",
    'import { askWith } from "#/scripts/./package-manager.internal.ts";\naskWith(seam, ["why"], options);',
    `imports ${internalModule}`,
  ],
  [
    "a relative import of the internal module",
    'import { askWith } from "./scripts/package-manager.internal.ts";\naskWith(seam, ["why"], options);',
    `imports ${internalModule}`,
  ],
  [
    "an extensionless import of the internal module",
    'import { askWith } from "#/scripts/package-manager.internal";\naskWith(seam, ["why"], options);',
    `imports ${internalModule}`,
  ],
  [
    "a re-export of the internal module",
    'export { askWith } from "#/scripts/package-manager.internal.ts";',
    `imports ${internalModule}`,
  ],
  [
    "a dynamic import of the internal module",
    'await import("#/scripts/package-manager.internal.ts");',
    `imports ${internalModule}`,
  ],
  [
    "a require of the internal module",
    'require("#/scripts/package-manager.internal.ts");',
    `imports ${internalModule}`,
  ],
  [
    "an import type of the internal module",
    'type S = import("#/scripts/package-manager.internal.ts").Seam;',
    `imports ${internalModule}`,
  ],
  [
    "a default import of child_process",
    'import cp from "node:child_process";\ncp.execFileSync(installedVp, ["why"]);',
    "execFileSync runs vp why itself",
  ],
  [
    "spread arguments",
    'const base = ["pm"];\nexecFileSync(installedVp, [...base, "pack"]);',
    "execFileSync runs vp pm itself",
  ],
  [
    "a chained shell command",
    'execSync("cd sub && vp why solid-js");',
    "execSync runs vp why itself",
  ],
  [
    "an object property holding vp",
    'const opts = { command: "vp" };\nspawn(opts.command, ["why"]);',
    "spawn runs vp why itself",
  ],
  [
    "an outer const shadowed only in a sibling block",
    'const cmd = "vp";\n{ const cmd = "echo"; spawn(cmd, ["hi"]); }\nspawn(cmd, ["why"]);',
    "spawn runs vp why itself",
  ],
  ["a bare vp shell command", 'execSync("cd sub && vp");', "execSync runs vp from PATH"],
  [
    "a const alias of a child_process namespace import",
    'import cp from "node:child_process";\nconst runner = cp;\nrunner.execFileSync("vp", ["why"]);',
    "execFileSync runs vp why itself",
  ],
  [
    "a shell template interpolating a const alias of installedVp",
    "const local = installedVp;\nexecSync(`${local} why`);",
    "execSync runs vp why itself",
  ],
  [
    "installedVp imported under another name",
    'import { installedVp as vp } from "#/scripts/repository.ts";\nexecFileSync(vp, ["why"]);',
    "execFileSync runs vp why itself",
  ],
  [
    "installedVp read from a namespace import",
    'import * as repository from "#/scripts/repository.ts";\nspawnSync(repository.installedVp, ["pm", "pack"]);',
    "spawnSync runs vp pm itself",
  ],
  [
    "a shell template interpolating installedVp imported under another name",
    'import { installedVp as vp } from "#/scripts/repository.ts";\nexecSync(`${vp} why`);',
    "execSync runs vp why itself",
  ],
  [
    "a shell template interpolating a const template",
    "const tail = `why ${name}`;\nexecSync(`${installedVp} ${tail}`);",
    "execSync runs vp why itself",
  ],
  ["a quoted shell subcommand", "execSync('vp \"why\" solid-js');", "execSync runs vp why itself"],
  [
    "a quoted shell subcommand through installedVp",
    "exec(`${installedVp} 'pm' pack`);",
    "exec runs vp pm itself",
  ],
];

const allowed: [what: string, code: string][] = [
  ["installedVp for another command", 'execFileSync(installedVp, ["fmt", file]);'],
  ["another program", 'execFileSync("vpx", ["pm"]);'],
  ["askPackageManager", 'askPackageManager(["why", name], options);'],
  ["a command array for another command", 'startServer({ command: [installedVp, "preview"] });'],
  ["a pattern's exec", 'const pattern = /vp/;\npattern.exec("vp why");'],
  ["a run of a function that is not a child process runner", 'run("vp", ["why"]);'],
  [
    "installedVp imported under another name from another module",
    'import { installedVp as vp } from "#/scripts/other.ts";\nexecFileSync(vp, ["why"]);',
  ],
  [
    "installedVp read from a namespace import of another module",
    'import * as other from "#/scripts/other.ts";\nexecFileSync(other.installedVp, ["why"]);',
  ],
  [
    "a parameter that shadows a constant that holds vp",
    'const tool = "vp";\nfunction f(tool: string) { execFileSync(tool, ["why"]); }',
  ],
  [
    "an inner const shadowing an outer vp constant",
    'const cmd = "vp";\nfunction f() { const cmd = "echo"; spawn(cmd, ["why"]); }',
  ],
  [
    "a catch binding that shadows a constant that holds vp",
    'const tool = "vp";\ntry {} catch (tool) { execFileSync(tool, ["why"]); }',
  ],
  [
    "a destructured parameter that shadows a constant that holds vp",
    'const tool = "vp";\nfunction f({ tool }: { tool: string }) { execFileSync(tool, ["why"]); }',
  ],
  [
    "a destructured const that shadows a constant that holds vp",
    'const tool = "vp";\nfunction f(o: { tool: string }) { const { tool } = o; execFileSync(tool, ["why"]); }',
  ],
  [
    "an array-destructured parameter that shadows a constant that holds vp",
    'const tool = "vp";\nfunction f([tool]: string[]) { execFileSync(tool, ["why"]); }',
  ],
];

test.for(refused)("the package-manager rule refuses %s", ([, code, problem]) => {
  const problems = packageManagerCallProblemsIn(
    parseText(`${imports}${code}\n`, ".ts"),
    "fixture.ts",
  );

  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain(problem);
});

test.for(allowed)("the package-manager rule allows %s", ([, code]) => {
  expect(
    packageManagerCallProblemsIn(parseText(`${imports}${code}\n`, ".ts"), "fixture.ts"),
  ).toEqual([]);
});

test(
  "the package-manager rule lets the public module and its test import the internal one, and holds that scripts/package-manager.ts declares only askPackageManager, with two parameters and no rest parameter, and installedVitePlusVersion, re-exports names of the internal module only by export { … } from under their own names, and counts those parameters only, not their types or the function's body",
  { tags: ["rule:script-test-asks-package"] },
  () => {
    const validFacadeLines = [
      'import { askWith } from "#/scripts/package-manager.internal.ts";',
      'export { pinnedPnpmOf } from "#/scripts/package-manager.internal.ts";',
      "export function installedVitePlusVersion() { return undefined; }",
      "export function askPackageManager(args: readonly string[], options: object) { return askWith(args, options); }",
    ];
    const validFacade = parseText(`${validFacadeLines.join("\n")}\n`, ".ts");
    const noFrom = `must not export without \`from\`; re-export with \`export { … } from\` or \`export type { … } from\` ${internalModule}.`;

    for (const file of mayImportTheInternalModule) {
      expect(packageManagerCallProblemsIn(validFacade, file)).toEqual([]);
    }

    for (const [code, problem] of [
      [
        "export function installedVitePlusVersion() { return undefined; }\nexport function askPackageManager(a: unknown, b: unknown, seam?: unknown) {}",
        "askPackageManager must take exactly 2 parameters and nothing else.",
      ],
      [
        "export function installedVitePlusVersion() { return undefined; }\nexport function askPackageManager(a: unknown, ...rest: unknown[]) {}",
        "askPackageManager must take exactly 2 parameters and nothing else.",
      ],
      [
        [
          "export function installedVitePlusVersion() { return undefined; }",
          "export function askPackageManager(a: unknown, b: unknown): string;",
          "export function askPackageManager(a: unknown, b: unknown, seam?: unknown): string;",
          'export function askPackageManager(a: unknown, b: unknown, seam?: unknown) { return ""; }',
        ].join("\n"),
        "askPackageManager must take exactly 2 parameters and nothing else.",
      ],
      [
        `${validFacadeLines.join("\n")}\nexport { askWith } from "#/scripts/package-manager.internal.ts";`,
        "must not re-export askWith from the public facade.",
      ],
      [
        `${validFacadeLines.join("\n")}\nexport { askWith as run } from "#/scripts/package-manager.internal.ts";`,
        "must not re-export askWith from the public facade.",
      ],
      [
        `${validFacadeLines.join("\n")}\nexport * from "#/scripts/package-manager.internal.ts";`,
        "must not wildcard-re-export from the public facade.",
      ],
      [
        `${validFacadeLines.join("\n")}\nexport const leak = askWith;`,
        "exports a declaration beyond the public facade.",
      ],
      [
        `${validFacadeLines.join("\n")}\nexport default askWith;`,
        "must not export default or export = from the public facade.",
      ],
      [
        `${validFacadeLines.join("\n")}\nexport default function askPackageManager(a: unknown, b: unknown) {}`,
        "must not export default or export = from the public facade.",
      ],
      [
        `${validFacadeLines.join("\n")}\nexport { pinnedPnpmOf } from "#/scripts/pinned.ts";`,
        `must re-export only from ${internalModule}.`,
      ],
      [
        `${validFacadeLines.join("\n")}\nexport { pinnedPnpmOf as pinned } from "#/scripts/package-manager.internal.ts";`,
        "must re-export pinnedPnpmOf under its own name, not pinned.",
      ],
      [
        `${validFacadeLines.join("\n")}\nimport { pinnedPnpmOf } from "#/scripts/pinned.ts";\nexport { pinnedPnpmOf };`,
        noFrom,
      ],
      [
        `${validFacadeLines.join("\n")}\nimport { pinnedPnpmOf } from "#/scripts/package-manager.internal.ts";\nexport { pinnedPnpmOf };`,
        noFrom,
      ],
      [
        `${validFacadeLines.join("\n")}\nimport type { Seam } from "#/scripts/package-manager.internal.ts";\nexport type { Seam };`,
        noFrom,
      ],
      [`${validFacadeLines.join("\n")}\nexport {};`, noFrom],
    ] as const) {
      expect(packageManagerCallProblemsIn(parseText(`${code}\n`, ".ts"), publicModule)).toEqual([
        `${publicModule}: ${problem}`,
      ]);
    }

    const reExportedVersionProblems = packageManagerCallProblemsIn(
      parseText(
        'export { installedVitePlusVersion } from "#/scripts/package-manager.internal.ts";\nexport function askPackageManager(a: unknown, b: unknown) {}\n',
        ".ts",
      ),
      publicModule,
    );
    expect(reExportedVersionProblems).toEqual(
      expect.arrayContaining([
        expect.stringContaining("must export function installedVitePlusVersion with 0 parameters."),
        expect.stringContaining(
          "must not re-export installedVitePlusVersion from the public facade.",
        ),
      ]),
    );

    const defaultVersionProblems = packageManagerCallProblemsIn(
      parseText(
        "export default function installedVitePlusVersion() { return undefined; }\nexport function askPackageManager(a: unknown, b: unknown) {}\n",
        ".ts",
      ),
      publicModule,
    );
    expect(defaultVersionProblems).toEqual([
      `${publicModule}: must export function installedVitePlusVersion with 0 parameters.`,
      `${publicModule}: must not export default or export = from the public facade.`,
    ]);
  },
);
