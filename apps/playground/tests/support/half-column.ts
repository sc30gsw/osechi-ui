import { createComponent, renderToString } from "@solidjs/web";
import type { Browser } from "playwright";
import { expect } from "vite-plus/test";
import type * as Library from "../../../../packages/core/src/index.ts";
import { library } from "../../../../packages/core/tests/built-library";
import { opened } from "#/tests/support/opening.ts";

const origin = "http://half-column.test";
const containerWidth = 600;
const breakpoints = { xs: "5em", sm: "10em", md: "20em", lg: "60em", xl: "70em" } as const;

export type Placement = "in the head" | "after the markup";

function grid() {
  return createComponent(library.Grid, {
    type: "container",
    breakpoints,
    get children() {
      return [
        createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "Half" }),
        createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "Other half" }),
      ];
    },
  });
}

export function halfColumnMarkup(theme?: Library.OsechiTheme): string {
  return renderToString(() =>
    theme === undefined
      ? grid()
      : createComponent(library.OsechiProvider, {
          theme,
          get children() {
            return grid();
          },
        }),
  );
}

export function pageWith(
  markup: string,
  sheet: string,
  placement: Placement,
  headOfTheApp = "",
): string {
  const body = `<div style="width:${containerWidth}px">${markup}</div>`;
  return placement === "in the head"
    ? `<!doctype html><html><head>${headOfTheApp}${sheet}</head><body>${body}</body></html>`
    : `<!doctype html><html><head>${headOfTheApp}</head><body>${body}${sheet}</body></html>`;
}

export type HalfColumnPage = { share: number; token: (name: string) => Promise<string> };

export async function onHalfColumnPage<T>(
  browser: Browser,
  html: string,
  files: Record<string, string>,
  read: (page: HalfColumnPage) => Promise<T>,
): Promise<T> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.route(`${origin}/**`, (route) => {
      const path = new URL(route.request().url()).pathname;
      const file = files[path];
      return file === undefined
        ? route.fulfill({ contentType: "text/html", body: html })
        : route.fulfill({ contentType: "text/css", body: file });
    });
    await opened(page, origin, "load");
    const share = await page
      .getByText("Half", { exact: true })
      .evaluate(
        (column) =>
          column.getBoundingClientRect().width /
          (column.parentElement?.getBoundingClientRect().width ?? 1),
      );
    return await read({
      share,
      token: (name) =>
        page.evaluate(
          (property) => getComputedStyle(document.documentElement).getPropertyValue(property),
          name,
        ),
    });
  } finally {
    await context.close();
  }
}

export function expectHalfARow(share: number): void {
  expect(share).toBeGreaterThan(0.4);
  expect(share).toBeLessThan(0.5);
}
