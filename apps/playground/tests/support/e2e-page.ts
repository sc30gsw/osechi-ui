import { surfaceOf, type Browser } from "@e2e-dev/web";
import type { App } from "e2e";
import type { Page } from "playwright";
import { playgroundEngines } from "#/e2e-engines.ts";
import { wholePage } from "#/tests/support/shows-only.ts";

function liveSurface(browser: Browser) {
  const engine = playgroundEngines[browser.name];
  return engine === undefined ? undefined : surfaceOf(engine);
}

export function playwrightPage(browser: Browser): Page {
  const page = liveSurface(browser)?.page();
  if (page === undefined) {
    throw new Error(`the ${browser.name} target exposes no live Playwright page`);
  }
  return page as Page;
}

export async function livePage(app: App, browser: Browser, path = wholePage): Promise<Page> {
  await app.open(path);
  return playwrightPage(browser);
}

export function playgroundUrl(app: App, path = wholePage): string {
  if (app.baseUrl === undefined) throw new Error("the playground target has no base URL");
  return new URL(path, app.baseUrl).toString();
}
