import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import { partsAddedOver } from "#/scripts/pull-request-check/added-parts.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const badge = join(repositoryRoot, "packages/core/src/Badge.tsx");
const core = join(repositoryRoot, "packages/core/src/index.ts");

function without(file: string, removed: RegExp): string {
  const text = readFileSync(file, "utf8");
  const left = text.replace(removed, "");
  if (left === text) throw new Error(`${file}: nothing matches ${removed}.`);
  return left;
}

describe("the parts that a pull request adds", () => {
  test("are none when the base's types take the same props", () => {
    expect(partsAddedOver(new Map([[badge, readFileSync(badge, "utf8")]]))).toEqual([]);
  });

  test("are the props that the base's types do not take", () => {
    expect(partsAddedOver(new Map([[badge, without(badge, /^ +circle\?: .+\n/m)]]))).toEqual([
      { component: "Badge", prop: "circle" },
    ]);
  });

  test("are every own prop of a component that the base does not export, and no prop that every component shares", () => {
    const before = new Map([[core, without(core, /^export \{ Badge\b.*\n/m)]]);
    const added = partsAddedOver(before);

    expect(new Set(added.map(({ component }) => component))).toEqual(new Set(["Badge"]));
    expect(added).toContainEqual({ component: "Badge", prop: "fullWidth" });
    expect(added).not.toContainEqual({ component: "Badge", prop: "unstyled" });
  });
});
