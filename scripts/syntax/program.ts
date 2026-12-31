import { resolve, sep } from "node:path";
import { serverFS } from "typescript/fs";
import { API, type Checker, type CompilerOptions } from "typescript/sync";
import type { Node, SourceFile } from "#/scripts/syntax/ast.ts";

type CompileError = { readonly code: number; readonly text: string };

export type Program = {
  sourceFile: (file: string) => SourceFile | undefined;
  checker: Checker;
  errorsIn: (file: string) => readonly CompileError[];
  dispose: () => void;
};

export const sharedSettings = resolve(import.meta.dirname, "../../tsconfig.base.json");
export const parseWithoutLibrariesOrImports: CompilerOptions = {
  allowJs: true,
  noLib: true,
  noResolve: true,
};
export const typeCheckedProjects = {
  scripts: { allowJs: true },
  withNodeTypes: { allowJs: true, types: ["node"] },
} as const satisfies Record<string, CompilerOptions>;
export type TypeCheckedProject = keyof typeof typeCheckedProjects;
const virtualFiles = new Map<string, string>();
const parsed = new Map<string, SourceFile>();
let compiler: API | undefined;
let virtualCount = 0;

function normalised(file: string): string {
  return resolve(file).split(sep).join("/");
}

function startedCompiler(): API {
  compiler ??= new API({
    fs: {
      directoryExists: serverFS.useOS,
      getAccessibleEntries: serverFS.useOS,
      realpath: serverFS.useOS,
      stat: serverFS.useOS,
      writeFile: serverFS.useOS,
      removeFile: serverFS.useOS,
      readFile: (file) => virtualFiles.get(normalised(file)) ?? serverFS.useOS,
      fileExists: (file) => (virtualFiles.has(normalised(file)) ? true : serverFS.useOS),
    },
  });
  return compiler;
}

function virtualPath(name: string): string {
  virtualCount += 1;
  return normalised(resolve(import.meta.dirname, `virtual-${virtualCount}-${name}`));
}

type Method = (...given: unknown[]) => unknown;

function remembering(checker: Checker, method: Method): Method {
  const known = new WeakMap<object, unknown>();
  return (...given) => {
    const [about, ...rest] = given;
    if (typeof about !== "object" || about === null || Array.isArray(about) || rest.length > 0) {
      return Reflect.apply(method, checker, given);
    }
    if (!known.has(about)) known.set(about, Reflect.apply(method, checker, given));
    return known.get(about);
  };
}

function rememberingAnswers(checker: Checker): Checker {
  const methods = new Map<PropertyKey, Method>();
  return new Proxy(checker, {
    get(target, name) {
      const member: unknown = Reflect.get(target, name, target);
      if (typeof member !== "function") return member;
      const method = methods.get(name) ?? remembering(target, member as Method);
      methods.set(name, method);
      return method;
    },
  });
}

function openProject(rootFiles: readonly string[], compilerOptions: CompilerOptions): Program {
  const config = virtualPath("tsconfig.json");
  virtualFiles.set(
    config,
    JSON.stringify({ extends: sharedSettings, compilerOptions, files: rootFiles }),
  );
  const snapshot = startedCompiler().createSnapshot({ openProjects: [config] });
  const project = snapshot.getConfiguredProject(config);
  if (!project) throw new Error(`${rootFiles.join(", ")}: TypeScript opened no program for these.`);
  return {
    sourceFile: (file) => project.program.getSourceFile(normalised(file)),
    checker: rememberingAnswers(project.checker),
    errorsIn: (file) => {
      const read = normalised(file);
      if (!project.program.getSourceFile(read)) {
        throw new Error(`${file}: TypeScript did not read this file.`);
      }
      return [
        ...project.program.getSyntacticDiagnostics(read),
        ...project.program.getSemanticDiagnostics(read),
      ].map(({ code, text }) => ({ code, text }));
    },
    dispose: () => {
      snapshot.dispose();
      virtualFiles.delete(config);
    },
  };
}

export function parseAll(files: readonly string[]): SourceFile[] {
  const paths = files.map(normalised);
  const missing = [...new Set(paths.filter((path) => !parsed.has(path)))];
  if (missing.length > 0) {
    const project = openProject(missing, parseWithoutLibrariesOrImports);
    for (const path of missing) {
      const source = project.sourceFile(path);
      if (source) parsed.set(path, source);
    }
    project.dispose();
  }
  return paths.map((path) => {
    const source = parsed.get(path);
    if (!source) throw new Error(`${path}: TypeScript could not read this file.`);
    return source;
  });
}

export function parse(file: string): SourceFile {
  return parseAll([file])[0];
}

export function virtualFile(text: string, extension: string): string {
  const file = virtualPath(`source${extension}`);
  virtualFiles.set(file, text);
  return file;
}

export function parseText(text: string, extension: string): SourceFile {
  return parse(virtualFile(text, extension));
}

export function rereadFiles(files: readonly string[]): void {
  startedCompiler()
    .createSnapshot({ fileNotifications: { changed: files.map(normalised) } })
    .dispose();
}

export function openProgram(
  rootFiles: readonly string[],
  project: TypeCheckedProject = "scripts",
): Program {
  return openProject(rootFiles.map(normalised), typeCheckedProjects[project]);
}

export function compileErrorsOf(files: readonly string[]): Map<string, readonly CompileError[]> {
  const program = openProgram(files);
  try {
    return new Map(files.map((file) => [file, program.errorsIn(file)]));
  } finally {
    program.dispose();
  }
}

export function withFilesAs<Result>(
  replaced: ReadonlyMap<string, string>,
  read: () => Result,
): Result {
  const paths = [...replaced.keys()].map(normalised);
  try {
    for (const [file, text] of replaced) virtualFiles.set(normalised(file), text);
    rereadFiles(paths);
    return read();
  } finally {
    for (const path of paths) virtualFiles.delete(path);
    rereadFiles(paths);
  }
}

export function compileErrorsWith(
  replaced: ReadonlyMap<string, string>,
  files: readonly string[],
): Map<string, readonly CompileError[]> {
  return withFilesAs(replaced, () => compileErrorsOf(files));
}

export function stringLiteralTypesOf(checker: Checker, node: Node): string[] {
  const type = checker.getTypeAtLocation(node);
  if (!type) return [];
  return ((type.isUnionType() ? type.getTypes() : undefined) ?? [type]).flatMap((part) =>
    part.isStringLiteralType() ? [String(part.value)] : [],
  );
}
