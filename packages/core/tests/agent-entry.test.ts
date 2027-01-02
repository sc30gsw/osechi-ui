import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { dist } from "#/tests/built-library.ts";

const importOfAnotherFile = /["']\.\/([\w.-]+\.jsx?)["']/g;

function filesReachedFrom(entry: string, reached = new Set<string>()): ReadonlySet<string> {
  if (reached.has(entry)) return reached;
  reached.add(entry);
  for (const [, file] of readFileSync(join(dist, entry), "utf8").matchAll(importOfAnotherFile))
    filesReachedFrom(file, reached);
  return reached;
}

const tellAnAgent = [
  "tell-agent-of-button.js",
  "tell-agent-of-checks.js",
  "tell-agent-of-choice.js",
  "tell-agent-of-entry.js",
  "tell-agent-of-options.js",
  "tell-agent-of-text.js",
];

test("only the entry for an agent brings the code that tells an agent of the native fields, so an app without an agent does not load it", () => {
  const entries = ["agent.jsx", "authoring.js", "index.js"];

  for (const file of tellAnAgent)
    expect(
      entries.filter((entry) => filesReachedFrom(entry).has(file)),
      file,
    ).toEqual(["agent.jsx"]);
  expect(filesReachedFrom("index.js")).toContain("agent-fields.js");
});
