import { globSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { parseAll, parseText } from "#/scripts/syntax.ts";
import {
  childrenConditionProblems,
  mergeObjectLiteralProblems,
  type Source,
} from "#/scripts/solid-sources.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const coreSourceFiles = globSync("packages/core/src/**/*.{ts,tsx}", { cwd: repositoryRoot });
const parsedCore = parseAll(coreSourceFiles.map((file) => join(repositoryRoot, file)));
const coreSources: Source[] = coreSourceFiles.map((file, index) => ({
  file,
  source: parsedCore[index],
}));

function sourcesOf(files: Record<string, string>): Source[] {
  return Object.entries(files).map(([file, text]) => ({
    file,
    source: parseText(text, file.slice(file.lastIndexOf("."))),
  }));
}

const modalContent = [
  "export function ModalContent(props: ModalContentProps) {",
  "  const modal = useModal();",
  "  const body = children(() => modal.mountsContent() && props.children);",
  "  return <div>{body()}</div>;",
  "}",
].join("\n");

test(
  "no function given to children() in packages/core/src reads props.children beside a condition that is not a memo, which the Modal content before bfeffdf2 did",
  { tags: ["rule:children-function-condition-memo"] },
  () => {
    expect(coreSourceFiles.length).toBeGreaterThan(0);
    expect(childrenConditionProblems(coreSources)).toEqual([]);

    const beforeTheFix = sourcesOf({
      "ModalContent.tsx": modalContent,
      "modal-base.ts":
        "export const base = (props, shown) => ({ mountsContent: () => props.keepMounted || shown() });",
    });
    expect(childrenConditionProblems(beforeTheFix)).toEqual([
      "ModalContent.tsx:3: the function given to children() reads props.children beside the condition `modal.mountsContent()`, which is not a memo, so each change of what that condition reads makes the children again. Memoise the condition with createMemo and read the memo here, as <Show when> does.",
    ]);
    const afterTheFix = sourcesOf({
      "ModalContent.tsx": modalContent,
      "modal-base.ts":
        "const mountsContent = createMemo(() => props.keepMounted || shown());\nexport const base = { mountsContent };",
    });
    expect(childrenConditionProblems(afterTheFix)).toEqual([]);

    const shapes = sourcesOf({
      "shapes.tsx": [
        "const open = createMemo(() => props.opened);",
        "const a = children(() => (open() ? props.children : undefined));",
        "const b = children(() => props.children ?? props.fallback);",
        "const c = children(() => props.label && props.children);",
        "const d = children(() => { if (props.opened) return props.children; });",
        "const e = children(() => props.icon || fallback());",
        "const f = children(() => props.children.map((child) => child && props.children));",
      ].join("\n"),
    });
    expect(childrenConditionProblems(shapes).map((problem) => problem.split(": the")[0])).toEqual([
      "shapes.tsx:4",
      "shapes.tsx:5",
    ]);
  },
);

test(
  "no function given to merge() in packages/core/src returns an object literal, which a source rebuilt on each run would",
  { tags: ["rule:merge-function-object-literal"] },
  () => {
    expect(mergeObjectLiteralProblems(coreSources)).toEqual([]);

    const shapes = sourcesOf({
      "parts.ts": [
        "const a = merge(props, () => ({ ...filled(props, [theme().defaultProps]) }));",
        "const b = merge(props, function () { if (shown()) return { open: true }; return props; });",
        "const c = merge(props, () => (shown() ? own : props));",
        "const d = merge(props, () => filled(props, [theme().defaultProps]));",
        "const e = merge(props, { get open() { return shown(); } });",
      ].join("\n"),
    });
    expect(mergeObjectLiteralProblems(shapes)).toEqual([
      "parts.ts:1: the function given to merge() returns an object literal, so merge memoises a new object on each run and every reader of its keys, children among them, runs again. Give merge the object itself, or getters on an object built once.",
      "parts.ts:2: the function given to merge() returns an object literal, so merge memoises a new object on each run and every reader of its keys, children among them, runs again. Give merge the object itself, or getters on an object built once.",
    ]);
  },
);
