import { ruleTag, type Rule } from "#/scripts/rules-table.ts";
import {
  commentsIn,
  descendants,
  parseText,
  staticPropertyName,
  ts,
  unwrapped,
} from "#/scripts/syntax.ts";

export type TaggedTest = {
  readonly file: string;
  readonly title: string;
  readonly tags: readonly string[];
  readonly assertsTypes: boolean;
};

export type HoldingWorld = {
  readonly tagged: readonly TaggedTest[];
  readonly lintRules: ReadonlySet<string>;
  readonly skills: ReadonlySet<string>;
  readonly storyExports: (file: string) => readonly string[];
};

type StoryReference = {
  readonly file: string;
  readonly story: string;
};

const backtickedSpan = /`([^`]+)`/g;
const concreteTestFile = /^(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.(?:test|e2e)\.(?:ts|tsx|mjs|js)$/;
const codeSpanOrQuote = /`([^`]*)`|"([^"]+)"/g;
const verifySkillName = /^verify-[a-z0-9-]+$/;
const storyListInFile =
  /stor(?:y|ies)\s+((?:`[A-Z][A-Za-z0-9]*`(?:,\s*and\s+|,\s*|\s+and\s+)?)+)\s+in\s+`([^`]+\.stories\.tsx)`/gi;
const prosePrefix = "Prose, because ";
const testRoots = new Set(["test", "it", "describe"]);
const parameterisedTestModifiers = new Set(["each", "for", "runIf", "skipIf"]);
const typeAssertionCallees = new Set(["expectTypeOf", "assertType"]);

function backtickedIn(text: string): string[] {
  return [...text.matchAll(backtickedSpan)].map((match) => match[1] ?? "");
}

function testFilesIn(text: string): string[] {
  return [...new Set(backtickedIn(text).filter((token) => concreteTestFile.test(token)))];
}

type DrivenTitle = { readonly file: string; readonly title: string };

function drivenTitlesIn(line: string): DrivenTitle[] {
  let file: string | undefined;
  return [...line.matchAll(codeSpanOrQuote)].flatMap(([, code, title]) => {
    if (code !== undefined && concreteTestFile.test(code)) file = code;
    return title === undefined || file === undefined ? [] : [{ file, title }];
  });
}

export function featureTitleProblems(
  path: string,
  text: string,
  titlesIn: (file: string) => readonly string[] | undefined,
): string[] {
  return text.split("\n").flatMap((line, index) => {
    const where = `${path}:${index + 1}`;
    const driven = Map.groupBy(drivenTitlesIn(line), ({ file }) => file);
    return [...driven].flatMap(([file, titles]) => {
      const held = titlesIn(file);
      if (held === undefined) {
        return [
          `${where} names \`${file}\`, which is no file from the repository root. Write its whole path.`,
        ];
      }
      return titles
        .filter(({ title }) => !held.some((found) => found.startsWith(title)))
        .map(
          ({ title }) =>
            `${where}: \`${file}\` holds no string that starts "${title}". Name the file that holds the test, or copy its title or the start of it, with %s for each \${…} of a template.`,
        );
    });
  });
}

function storyReferencesIn(text: string): StoryReference[] {
  const references: StoryReference[] = [];
  for (const match of text.matchAll(storyListInFile)) {
    const names = backtickedIn(match[1] ?? "");
    const file = match[2] ?? "";
    for (const story of names) {
      references.push({ file, story });
    }
  }
  return references;
}

function rowLabel(rule: Rule): string {
  return `AGENTS.md:${rule.line} (\`${rule.id}\`)`;
}

function storyExportProblems(
  rule: Rule,
  world: HoldingWorld,
): {
  readonly count: number;
  readonly problems: string[];
} {
  const references = storyReferencesIn(rule.enforcedBy);
  const problems: string[] = [];
  for (const { file, story } of references) {
    if (!world.storyExports(file).includes(story)) {
      problems.push(
        `${rowLabel(rule)} names story \`${story}\` in \`${file}\`, which does not export it. Export the story or drop it from the row.`,
      );
    }
  }
  return { count: references.length, problems };
}

function testHoldingProblems(
  rule: Rule,
  world: HoldingWorld,
  requireTypeAssertion: boolean,
): string[] {
  const tag = ruleTag(rule.id);
  const matching = world.tagged.filter((entry) => entry.tags.includes(tag));
  const namedFiles = testFilesIn(rule.enforcedBy);
  const stories = storyExportProblems(rule, world);
  const problems = [...stories.problems];

  const heldOnlyByStories = !requireTypeAssertion && namedFiles.length === 0 && stories.count > 0;
  if (matching.length === 0 && !heldOnlyByStories) {
    problems.push(
      `${rowLabel(rule)}: no test is tagged \`${tag}\`. Tag the test that fails when this rule breaks, or change the row's level.`,
    );
  }
  for (const file of namedFiles) {
    if (!matching.some((entry) => entry.file === file)) {
      problems.push(
        `${rowLabel(rule)} names \`${file}\`, which holds no test tagged \`${tag}\`. Tag the test that fails when this rule breaks, or drop the file from the row.`,
      );
    }
  }
  if (
    requireTypeAssertion &&
    matching.length > 0 &&
    !matching.some((entry) => entry.assertsTypes)
  ) {
    problems.push(
      `${rowLabel(rule)}: level is \`type\`, but no test tagged \`${tag}\` holds a type assertion (\`expectTypeOf\`, \`assertType\`, or \`@ts-expect-error\`). Add a type assertion or set its level to \`test\`.`,
    );
  }
  return problems;
}

function lintHoldingProblems(rule: Rule, world: HoldingWorld): string[] {
  const namedRule = backtickedIn(rule.enforcedBy).some((token) => world.lintRules.has(token));
  if (namedRule) return [];
  return [
    `${rowLabel(rule)}: level is \`lint\`, but its cell names no configured lint rule or true compiler option. Name the rule or option, or change the row's level.`,
  ];
}

function verificationHoldingProblems(rule: Rule, world: HoldingWorld): string[] {
  const namedSkill = backtickedIn(rule.enforcedBy).some(
    (token) => verifySkillName.test(token) && world.skills.has(token),
  );
  if (namedSkill) return [];
  return [
    `${rowLabel(rule)}: level is \`verification\`, but its cell names no existing \`verify-*\` skill. Name the skill or change the row's level.`,
  ];
}

function proseHoldingProblems(rule: Rule, world: HoldingWorld): string[] {
  const problems: string[] = [];
  const tag = ruleTag(rule.id);
  const hasReason =
    rule.enforcedBy.startsWith(prosePrefix) &&
    rule.enforcedBy.slice(prosePrefix.length).trim().length > 0;
  if (!hasReason) {
    problems.push(
      `${rowLabel(rule)}: level is \`prose\`, so its cell must start with "${prosePrefix}" followed by a reason.`,
    );
  }
  for (const file of testFilesIn(rule.enforcedBy)) {
    problems.push(
      `${rowLabel(rule)}: level is \`prose\`, so its cell may not name test file \`${file}\`. Set its level to \`test\` or drop the test file.`,
    );
  }
  if (world.tagged.some((entry) => entry.tags.includes(tag))) {
    problems.push(
      `${rowLabel(rule)}: level is \`prose\`, but a test is tagged \`${tag}\`. A test holds it, so set its level to \`test\`.`,
    );
  }
  return problems;
}

export function holdingProblems(rule: Rule, world: HoldingWorld): string[] {
  switch (rule.level) {
    case "test":
      return testHoldingProblems(rule, world, false);
    case "type":
      return testHoldingProblems(rule, world, true);
    case "lint":
      return lintHoldingProblems(rule, world);
    case "verification":
      return verificationHoldingProblems(rule, world);
    case "prose":
      return proseHoldingProblems(rule, world);
    default: {
      const exhaustive: never = rule.level;
      return exhaustive;
    }
  }
}

export function untaggedRootTestFiles(
  rootTestFiles: readonly string[],
  tagged: readonly TaggedTest[],
): string[] {
  const taggedFiles = new Set(
    tagged.filter((entry) => entry.tags.length > 0).map((entry) => entry.file),
  );
  return rootTestFiles
    .filter((file) => !taggedFiles.has(file))
    .map(
      (file) =>
        `${file}: holds no test tagged with a rule id. Tag the test that holds its rule, or add a row to AGENTS.md.`,
    );
}

const ignoredTestModifiers = new Set(["skip", "todo"]);

function isTestCallee(expression: ts.Expression): boolean {
  const inner = unwrapped(expression);
  if (ts.isIdentifier(inner)) return testRoots.has(inner.text);
  if (ts.isPropertyAccessExpression(inner)) {
    return !ignoredTestModifiers.has(inner.name.text) && isTestCallee(inner.expression);
  }
  if (ts.isCallExpression(inner) && ts.isPropertyAccessExpression(inner.expression)) {
    const method = inner.expression.name.text;
    return parameterisedTestModifiers.has(method) && isTestCallee(inner.expression.expression);
  }
  if (ts.isTaggedTemplateExpression(inner) && ts.isPropertyAccessExpression(inner.tag)) {
    const method = inner.tag.name.text;
    return (method === "each" || method === "for") && isTestCallee(inner.tag.expression);
  }
  return false;
}

function literalTextOf(node: ts.Expression): string | undefined {
  const inner = unwrapped(node);
  return ts.isStringLiteralLikeNode(inner) ? inner.text : undefined;
}

function tagsInOptions(node: ts.Expression): string[] | undefined {
  const inner = unwrapped(node);
  if (!ts.isObjectLiteralExpression(inner)) return undefined;
  for (const property of inner.properties) {
    if (!ts.isPropertyAssignment(property) || staticPropertyName(property) !== "tags") continue;
    const initializer = unwrapped(property.initializer);
    if (!ts.isArrayLiteralExpression(initializer)) return undefined;
    return initializer.elements.flatMap((element) => {
      const text = literalTextOf(element);
      return text === undefined ? [] : [text];
    });
  }
  return undefined;
}

function hasIgnoredTestModifier(expression: ts.Expression): boolean {
  const inner = unwrapped(expression);
  if (ts.isPropertyAccessExpression(inner)) {
    return ignoredTestModifiers.has(inner.name.text) || hasIgnoredTestModifier(inner.expression);
  }
  if (ts.isCallExpression(inner) && ts.isPropertyAccessExpression(inner.expression)) {
    return hasIgnoredTestModifier(inner.expression);
  }
  if (ts.isTaggedTemplateExpression(inner) && ts.isPropertyAccessExpression(inner.tag)) {
    return hasIgnoredTestModifier(inner.tag);
  }
  return false;
}

function isRuleEnabled(value: unknown): boolean {
  const severity = Array.isArray(value) ? value[0] : value;
  return severity !== "off" && severity !== 0 && severity !== undefined;
}

function addEnabledRules(target: Set<string>, rules: unknown): void {
  if (typeof rules !== "object" || rules === null) return;
  for (const [key, value] of Object.entries(rules)) {
    if (isRuleEnabled(value)) target.add(key);
  }
}

function addOverrideRules(target: Set<string>, overrides: unknown): void {
  if (!Array.isArray(overrides)) return;
  for (const override of overrides) {
    if (typeof override === "object" && override !== null) {
      addEnabledRules(target, Reflect.get(override, "rules"));
    }
  }
}

function addTrueCompilerOptions(target: Set<string>, compilerOptions: unknown): void {
  if (typeof compilerOptions !== "object" || compilerOptions === null) return;
  for (const [key, value] of Object.entries(compilerOptions)) {
    if (value === true) target.add(key);
  }
}

export function enabledLintRulesOf(lintConfig: unknown, compilerOptions: unknown): Set<string> {
  const configured = new Set<string>();
  if (typeof lintConfig === "object" && lintConfig !== null) {
    addEnabledRules(configured, Reflect.get(lintConfig, "rules"));
    addOverrideRules(configured, Reflect.get(lintConfig, "overrides"));
  }
  addTrueCompilerOptions(configured, compilerOptions);
  return configured;
}

function hasTypeAssertion(
  body: ts.Expression,
  source: ts.SourceFile,
  comments: readonly { readonly pos: number; readonly end: number; readonly text: string }[],
): boolean {
  const hasCall = descendants(body).some(
    (node) =>
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      typeAssertionCallees.has(node.expression.text),
  );
  if (hasCall) return true;
  const start = body.getStart(source);
  return comments.some(
    (comment) =>
      comment.pos >= start && comment.end <= body.end && comment.text.includes("@ts-expect-error"),
  );
}

function collectTaggedTests(
  node: ts.Node,
  file: string,
  source: ts.SourceFile,
  comments: readonly { readonly pos: number; readonly end: number; readonly text: string }[],
  found: TaggedTest[],
): void {
  if (ts.isCallExpression(node) && hasIgnoredTestModifier(node.expression)) {
    return;
  }
  if (ts.isCallExpression(node) && node.arguments.length >= 3 && isTestCallee(node.expression)) {
    const [titleArgument, optionsArgument, bodyArgument] = node.arguments;
    if (
      titleArgument !== undefined &&
      optionsArgument !== undefined &&
      bodyArgument !== undefined
    ) {
      const tags = tagsInOptions(optionsArgument);
      if (tags !== undefined) {
        found.push({
          file,
          title: literalTextOf(titleArgument) ?? titleArgument.getText(source),
          tags,
          assertsTypes: hasTypeAssertion(bodyArgument, source, comments),
        });
      }
    }
  }
  node.forEachChild((child) => collectTaggedTests(child, file, source, comments, found));
}

function stringTextOf(node: ts.Node): string | undefined {
  if (ts.isStringLiteralLikeNode(node)) return node.text;
  if (!ts.isTemplateExpression(node)) return undefined;
  return node.head.text + node.templateSpans.map(({ literal }) => `%s${literal.text}`).join("");
}

export function stringsOfFile(file: string, text: string): string[] {
  return descendants(parseText(text, file.endsWith(".tsx") ? ".tsx" : ".ts")).flatMap(
    (node) => stringTextOf(node) ?? [],
  );
}

export function taggedTestsIn(file: string, text: string): TaggedTest[] {
  const source = parseText(text, file.endsWith(".tsx") ? ".tsx" : ".ts");
  const comments = commentsIn(source);
  const found: TaggedTest[] = [];
  collectTaggedTests(source, file, source, comments, found);
  return found;
}
