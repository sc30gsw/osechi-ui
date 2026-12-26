import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { distSpecifier, libraryLayout } from "../../scripts/dist-specifiers.ts";
import { STYLEX_MODULE } from "#/stylex-module.mjs";

const PARTS_MODULE = "parts";
const PARTS_DECLARATION = `${PARTS_MODULE}.d.ts`;
const PART_TYPE = "CompiledPart";
const DECLARATION_SUFFIX = ".d.ts";
const DECLARATIONS_WRITTEN_WITH_TYPE_ERRORS = 2;
const LOCAL_SPECIFIER = /(\bfrom\s+|\bimport\()"(#\/[^"]+)"/g;
const EXTENSIONLESS_RELATIVE_SPECIFIER = /(\bfrom\s+|\bimport\()"(\.{1,2}\/[^"]+?)(?<!\.js)"/g;
const JAVASCRIPT_SUFFIX = ".js";
const KEPT_BETWEEN_BUILDS = join("node_modules", ".cache", "declarations");
const STYLES_DECLARATION = /^declare const (\w+): Readonly<\{$/;
const PART_KEY = /^ {4}readonly ("[^"]+"|[A-Za-z_$][\w$]*):/;

function braceDelta(line) {
  return [...line].reduce(
    (depth, character) => depth + (character === "{" ? 1 : character === "}" ? -1 : 0),
    0,
  );
}

function stylesDeclarationEnd(lines, start) {
  let depth = 0;
  for (let index = start; index < lines.length; index += 1) {
    depth += braceDelta(lines[index]);
    if (depth === 0) return index;
  }
  throw new Error(`The declaration that starts at "${lines[start]}" never closes.`);
}

function partImport(specifier) {
  return ["import type { ", PART_TYPE, " } from ", JSON.stringify(specifier), ";"].join("");
}

export function withoutStylexTypes(text, { partTypeFrom }) {
  const lines = text.split("\n");
  const written = [];
  let replaced = false;
  for (let index = 0; index < lines.length; index += 1) {
    const declaration = STYLES_DECLARATION.exec(lines[index]);
    const end = declaration === null ? -1 : stylesDeclarationEnd(lines, index);
    const body = end === -1 ? [] : lines.slice(index, end + 1);
    if (declaration === null || !body.some((line) => line.includes("stylex."))) {
      written.push(lines[index]);
      continue;
    }
    const parts = body.flatMap((line) => {
      const key = PART_KEY.exec(line)?.[1];
      return key === undefined ? [] : [key.startsWith('"') ? key : JSON.stringify(key)];
    });
    if (parts.length === 0) {
      throw new Error(`${declaration[1]} names no part, so its type has nothing to keep.`);
    }
    written.push(
      `declare const ${declaration[1]}: Readonly<Record<${parts.join(" | ")}, ${PART_TYPE}>>;`,
    );
    replaced = true;
    index = end;
  }
  const unwrapped = written
    .join("\n")
    .replace(/^import \* as stylex from "@stylexjs\/stylex";\n/m, "")
    .replace(/stylex\.VarGroup<(Readonly<\{[\s\S]*?\n\}>), symbol>;/g, "$1;");
  return replaced && partTypeFrom !== undefined
    ? `${partImport(partTypeFrom)}\n${unwrapped}`
    : unwrapped;
}

export function withLocalSpecifiers(text, { importer, layout }) {
  return text
    .replace(
      LOCAL_SPECIFIER,
      (_, opening, specifier) => `${opening}"${distSpecifier(specifier, importer, layout)}"`,
    )
    .replace(
      EXTENSIONLESS_RELATIVE_SPECIFIER,
      (_, opening, specifier) => `${opening}"${specifier}${JAVASCRIPT_SUFFIX}"`,
    );
}

function missingTargets(file, text) {
  return [...text.matchAll(/(?:\bfrom\s+|\bimport\()"(\.{1,2}\/[^"]+)\.js"/g)]
    .map((match) => match[1])
    .filter((target) => !existsSync(join(file, "..", `${target}${DECLARATION_SUFFIX}`)));
}

function declarationFiles(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(DECLARATION_SUFFIX))
    .map((entry) => join(entry.parentPath, entry.name));
}

function hasASource(sourceDirectory, declaration) {
  const source = join(sourceDirectory, declaration.slice(0, -DECLARATION_SUFFIX.length));
  return existsSync(`${source}.ts`) || existsSync(`${source}.tsx`);
}

export function emitDeclarations(packageRoot, outputDirectory) {
  const sourceDirectory = join(packageRoot, "src");
  const kept = join(packageRoot, KEPT_BETWEEN_BUILDS);
  const emitted = join(kept, "emitted");
  const require = createRequire(import.meta.url);
  const tsc = join(require.resolve("typescript/package.json"), "..", "bin", "tsc");
  const run = spawnSync(
    process.execPath,
    [
      tsc,
      "-p",
      join(packageRoot, "tsconfig.json"),
      "--noEmit",
      "false",
      "--declaration",
      "--emitDeclarationOnly",
      "--noCheck",
      "--incremental",
      "--tsBuildInfoFile",
      join(kept, "state.tsbuildinfo"),
      "--outDir",
      emitted,
      "--rootDir",
      sourceDirectory,
      "--customConditions",
      "null",
    ],
    { cwd: packageRoot, encoding: "utf8" },
  );
  if (run.status !== 0 && run.status !== DECLARATIONS_WRITTEN_WITH_TYPE_ERRORS) {
    throw new Error(`tsc wrote no declarations:\n${run.stdout}${run.stderr}`);
  }
  for (const file of declarationFiles(emitted)) {
    const name = relative(emitted, file);
    if (hasASource(sourceDirectory, name)) cpSync(file, join(outputDirectory, name));
  }
  return declarationFiles(outputDirectory);
}

export function buildDeclarations(packageRoot, partTypeFrom = `./${PARTS_MODULE}.js`) {
  const layout = libraryLayout(packageRoot, { ".ts": ".js", ".tsx": ".js" });
  for (const file of emitDeclarations(packageRoot, layout.outputDirectory)) {
    const name = relative(layout.outputDirectory, file);
    const source = join(layout.sourceDirectory, `${name.slice(0, -DECLARATION_SUFFIX.length)}.ts`);
    const text = readFileSync(file, "utf8");
    const written = withoutStylexTypes(withLocalSpecifiers(text, { importer: source, layout }), {
      partTypeFrom: name === PARTS_DECLARATION ? undefined : partTypeFrom,
    });
    if (written.includes(STYLEX_MODULE) || /(?<![\w.])stylex\./.test(written)) {
      throw new Error(
        `${relative(packageRoot, file)} still names ${STYLEX_MODULE} after its types were rewritten. A consumer would need it installed to read this file's types.`,
      );
    }
    const missing = missingTargets(file, written);
    if (missing.length > 0) {
      throw new Error(
        `${relative(packageRoot, file)} imports ${missing.join(", ")}, and no declaration file is there, so a consumer's compiler cannot resolve it.`,
      );
    }
    writeFileSync(file, written);
  }
}
