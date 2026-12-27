import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Day } = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

test.each([
  ["plain", {}],
  ["selected", { selected: true }],
  ["in a range", { inRange: true }],
  ["highlighted as today", { highlightToday: true }],
])(
  "a Day that is %s keeps its background under the pointer in a disabled fieldset",
  async (_, look) => {
    const today = Temporal.Now.plainDateISO().toString();
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <fieldset disabled>
          <Day date={today} {...look} />
        </fieldset>
      ),
      host,
    );
    onTestFinished(async () => {
      await userEvent.unhover(host);
      dispose();
      host.remove();
    });
    flush();
    const day = host.querySelector("button");
    if (day === null) throw new Error("no Day");
    const background = () => getComputedStyle(day).backgroundColor;
    const before = background();

    await page.elementLocator(day).hover();

    expect(day.matches(":hover"), "under the pointer").toBe(true);
    expect(background()).toBe(before);
  },
);
