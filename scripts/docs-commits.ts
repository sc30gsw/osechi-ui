import { extname, matchesGlob, relative } from "node:path";
import { typeOf } from "#/scripts/fixes-carry-tests.ts";
import { type Commit, git, gitRun } from "#/scripts/git.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { commentsIn, parseText, ts } from "#/scripts/syntax.ts";

type FileState = { mode: string; text: () => string };

type FileChange = { path: string; before: FileState | undefined; after: FileState | undefined };

type ComparedCommit = Pick<Commit, "sha" | "subject"> & {
  compared: readonly ["--cached"] | readonly [before: string, after: string];
};

export const documentationFiles = [
  "**/*.md",
  "**/.*/**/*.md",
  "scripts/migration/**/*.json",
] as const;

export const skillLinks = ".claude/skills/*";

const symbolicLink = "120000";
const absent = "000000";
const fixtures = "fixtures";
const spaceAndTrailingSeparators = /\s+|[,;](?=\s*})|,(?=\s*[)\]>])/g;
const blankLines = /^[ \t\r]*\n[ \t\r\n]*$/;
const keepsItsSpace: readonly ((node: ts.Node) => boolean)[] = [
  ts.isStringLiteralLikeNode,
  ts.isTemplateHead,
  ts.isTemplateMiddle,
  ts.isTemplateTail,
  ts.isRegularExpressionLiteral,
  ts.isJsxText,
];
const rawChange = /:(\d+) (\d+) (\w+) (\w+) \w\0([^\0]+)\0/g;
const thisModule = relative(repositoryRoot, import.meta.filename);
const grammars: ReadonlyMap<string, ".ts" | ".tsx"> = new Map([
  [".ts", ".ts"],
  [".mjs", ".ts"],
  [".tsx", ".tsx"],
]);

function isDocumentation({ path, before, after }: FileChange): boolean {
  const isDocumentationFile =
    documentationFiles.some((pattern) => matchesGlob(path, pattern)) &&
    !path.split("/").includes(fixtures);
  const isSkillLink =
    matchesGlob(path, skillLinks) &&
    [before, after].every((state) => state === undefined || state.mode === symbolicLink);
  return isDocumentationFile || isSkillLink;
}

function withoutComments(source: ts.SourceFile): string {
  let text = source.text;
  for (const { pos, end } of commentsIn(source)) {
    text = `${text.slice(0, pos)}${" ".repeat(end - pos)}${text.slice(end)}`;
  }
  return text;
}

function rendersNothing(node: ts.Node): boolean {
  return ts.isJsxText(node)
    ? blankLines.test(node.text)
    : ts.isJsxExpression(node) && node.expression === undefined;
}

function codeOf(text: string, grammar: ".ts" | ".tsx"): string {
  const source = parseText(text, grammar);
  const code = withoutComments(source);
  const pieces: unknown[] = [];
  const visit = (node: ts.Node): void => {
    pieces.push(node.kind);
    if (keepsItsSpace.some((isKind) => isKind(node))) {
      pieces.push(code.slice(ts.isJsxText(node) ? node.pos : node.getStart(source), node.end));
      return;
    }
    let cursor = node.pos;
    node.forEachChild((child) => {
      if (!rendersNothing(child)) {
        pieces.push(code.slice(cursor, child.pos).replace(spaceAndTrailingSeparators, ""));
        visit(child);
      }
      cursor = child.end;
    });
    const rest = code.slice(cursor, node.end).replace(spaceAndTrailingSeparators, "");
    pieces.push(rest.replace(/[,;]$/, ""));
  };
  visit(source);
  return JSON.stringify(pieces);
}

export function changesCode(change: FileChange): boolean {
  if (isDocumentation(change)) return false;
  const { path, before, after } = change;
  const grammar = grammars.get(extname(path));
  if (grammar === undefined || before === undefined || after === undefined) return true;
  return (
    before.mode !== after.mode || codeOf(before.text(), grammar) !== codeOf(after.text(), grammar)
  );
}

function fileState(mode: string, blob: string): FileState | undefined {
  return mode === absent ? undefined : { mode, text: () => git(["cat-file", "blob", blob]) };
}

function changesIn(compared: ComparedCommit["compared"]): FileChange[] {
  const raw = git([
    "diff",
    "--raw",
    "-z",
    "--no-abbrev",
    "--no-renames",
    "--no-relative",
    ...compared,
  ]);
  return [...raw.matchAll(rawChange)].map(
    ([, beforeMode = "", afterMode = "", beforeBlob = "", afterBlob = "", path = ""]) => ({
      path,
      before: fileState(beforeMode, beforeBlob),
      after: fileState(afterMode, afterBlob),
    }),
  );
}

export function madeUnderTheDocsRule({ sha }: Pick<Commit, "sha">): boolean {
  return gitRun(["cat-file", "-e", `${sha}^:${thisModule}`]).status === 0;
}

export function docsCommitsChangingCode(commits: readonly ComparedCommit[]): string[] {
  return commits
    .filter(({ subject }) => typeOf(subject) === "docs")
    .flatMap(({ sha, subject, compared }) => {
      const code = changesIn(compared)
        .filter(changesCode)
        .map(({ path }) => path);
      return code.length === 0
        ? []
        : [
            `${sha.slice(0, 7)} "${subject}" is a docs commit that changes code in ${code.join(", ")}. A docs commit changes only documentationFiles in scripts/docs-commits.ts outside a ${fixtures} folder, skill links, and comments in script files (${[...grammars.keys()].join(", ")}). A file of any other kind is code, its comments included, and so is a script file added, deleted or changed in mode. Commit the code on its own, under the type that says what it changes, with what that type asks for: a fix brings the test that fails without it.`,
          ];
    });
}
