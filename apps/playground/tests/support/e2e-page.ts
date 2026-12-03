import { surfaceOf, type Browser } from "@e2e-dev/web";
import type { BrowserContext, Page } from "playwright";
import { playgroundEngines } from "#/e2e-engines.ts";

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

export function playwrightContext(browser: Browser): BrowserContext {
  const context = liveSurface(browser)?.context();
  if (context === undefined) {
    throw new Error(`the ${browser.name} target exposes no live Playwright context`);
  }
  return context as BrowserContext;
}
