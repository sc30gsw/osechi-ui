import { expect, test } from "vite-plus/test";
import { mergedSettings } from "#/scripts/lint/settings.ts";

test("the settings of two files become one, with the overrides of each file kept in its order", () => {
  const off = { files: ["b/**"], rules: { eqeqeq: "off" as const } };
  const own = { files: ["a/**"], rules: { "osechi/no-x": "error" as const } };

  expect(
    mergedSettings(
      {
        "a.ts": { rules: { eqeqeq: "error" }, overrides: [off] },
        "b.ts": { overrides: [own] },
      },
      ["no-x"],
    ),
  ).toEqual({ rules: { eqeqeq: "error" }, overrides: [off, own] });
});

test("a rule that two files set is refused, so the names of the files never decide which one wins", () => {
  expect(() =>
    mergedSettings(
      {
        "a.ts": { rules: { "no-console": "error" } },
        "b.ts": { overrides: [{ files: ["b/**"], rules: { "no-console": "off" } }] },
      },
      [],
    ),
  ).toThrow("a.ts and b.ts both set no-console");
});

test("a rule of the repository's own that no file sets is refused, so a new rule is never left out of lint", () => {
  expect(() => mergedSettings({ "a.ts": { rules: { eqeqeq: "error" } } }, ["no-x"])).toThrow(
    "No file of scripts/lint/settings sets osechi/no-x",
  );
});
