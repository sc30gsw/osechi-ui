import * as fc from "fast-check";
import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { headPage } from "#/spec/head-page.ts";
import { createFavicon } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { command } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Model = { urls: string[]; shown: string | undefined };
type Page = { setters: ((url: string) => void)[]; hrefs: () => (string | null)[] };

const url = fc.constantFrom("", "data:,a", "data:,b.svg", "data:,c.png");

function matches({ shown }: Model, { hrefs }: Page): void {
  expect(hrefs()).toEqual(shown === undefined ? [] : [shown]);
}

test("for any calls and changes of their urls, the page has one icon, the url that changed last", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.commands([
        url.map((first) =>
          command<Model, Page>(`call with "${first}"`, (model, page) => {
            const [current, setCurrent] = createSignal(first);
            page.setters.push(setCurrent);
            mount(() => createFavicon(current));
            model.urls.push(first);
            if (first !== "") model.shown = first;
            matches(model, page);
          }),
        ),
        fc.tuple(fc.nat(3), url).map(([call, next]) =>
          command<Model, Page>(`change ${call} to "${next}"`, (model, page) => {
            const set = page.setters[call];
            if (set === undefined) return;
            set(next);
            flush();
            if (next !== "" && next !== model.urls[call]) model.shown = next;
            model.urls[call] = next;
            matches(model, page);
          }),
        ),
      ]),
      (commands) => {
        const page = headPage();
        try {
          fc.modelRun(
            () => ({
              model: { urls: [], shown: undefined },
              real: { setters: [], hrefs: () => page.icons().map(({ href }) => href) },
            }),
            commands,
          );
        } finally {
          unmount();
          page.restore();
        }
      },
    ),
  );
});
