import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, test } from "vite-plus/test";
import { libraryComponentProps, libraryEntries } from "#/scripts/component-props.ts";
import { composedPackages } from "#/scripts/libraries.ts";
import { partsAddedOver } from "#/scripts/pull-request-check/added-parts.ts";
import { partsAdded } from "#/scripts/pull-request-parts.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const badge = join(repositoryRoot, "packages/core/src/Badge.tsx");
const modals = join(repositoryRoot, "packages/modals/src/types.ts");
const core = join(repositoryRoot, "packages/core/src/index.ts");

function without(file: string, removed: RegExp): string {
  const text = readFileSync(file, "utf8");
  const left = text.replace(removed, "");
  if (left === text) throw new Error(`${file}: nothing matches ${removed}.`);
  return left;
}

const addedByNoChange = partsAddedOver([new Map([[badge, readFileSync(badge, "utf8")]])]);

describe("the parts that a pull request adds", () => {
  beforeAll(() => {
    libraryComponentProps([...libraryEntries, ...composedPackages.map(({ entry }) => entry)]);
  });

  test("are none when the base's types take the same props", () => {
    expect(addedByNoChange).toEqual([]);
  });

  test("are the props that the base's types do not take", () => {
    expect(partsAddedOver([new Map([[badge, without(badge, /^ +circle\?: .+\n/m)]])])).toEqual([
      { component: "Badge", prop: "circle" },
    ]);
  });

  test("are read from a package that is built on the components too", () => {
    expect(
      partsAddedOver([new Map([[modals, without(modals, /^ +modalProps\?: .+\n/m)]])]),
    ).toEqual([{ component: "ModalsProvider", prop: "modalProps" }]);
  });

  test("leave out a prop that main took before the branch merged it, though the parent lacks it", () => {
    const parent = new Map([[badge, without(badge, /^ +circle\?: .+\n/m)]]);
    const main = new Map([[badge, readFileSync(badge, "utf8")]]);

    expect(partsAddedOver([parent, main])).toEqual([]);
  });

  test("leave out a prop with nothing to see, and name a new component by itself when it has no other", () => {
    const prop = (name: string, type: string, callable = true) => ({
      name,
      type,
      callable,
      shared: false,
    });
    const unseen = [
      prop("onChange", "ChangeHandler"),
      prop("rootRef", "(element: HTMLElement) => void"),
      prop("zIndex", "string | number", false),
    ];
    const seen = [
      prop("getTickProps", "(date: string) => TickProps"),
      prop("onLabel", "Element", false),
    ];

    expect(partsAdded({ Gauge: [] }, { Gauge: [...unseen, ...seen] })).toEqual([
      { component: "Gauge", prop: "getTickProps" },
      { component: "Gauge", prop: "onLabel" },
    ]);
    expect(partsAdded({}, { Gauge: unseen })).toEqual([{ component: "Gauge" }]);
  });

  test("are every own prop to see of a component that the base does not export, and no prop that every component shares", () => {
    const before = new Map([[core, without(core, /^export \{ Badge\b.*\n/m)]]);
    const added = partsAddedOver([before]);

    expect(added.filter(({ component }) => component !== "Badge")).toEqual([]);
    expect(added).toContainEqual({ component: "Badge", prop: "fullWidth" });
    expect(added).not.toContainEqual({ component: "Badge", prop: "unstyled" });
  });
});
