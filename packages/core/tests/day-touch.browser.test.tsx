import { beforeAll, expect, test } from "vite-plus/test";
import { library } from "#/tests/font-family.ts";
import { mounted, textOfTheStylesheets } from "#/tests/touch-page.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Day } = library;

beforeAll(linkLibraryStylesheets);

test("the text of a static day can be selected, by the prefixed property too", async () => {
  const root = mounted(() => <Day date="2026-01-15" static />).firstElementChild as HTMLElement;
  const css = await textOfTheStylesheets();

  expect(getComputedStyle(root).userSelect).toBe("auto");
  expect(
    [...root.classList].map((name) => `.${name}[data-static]{-webkit-user-select:auto}`),
  ).toSatisfy((rules: string[]) => rules.some((rule) => css.includes(rule)));
});
