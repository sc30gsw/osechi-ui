import { web, type WebEngine } from "@e2e-dev/web";
import { enginesToVerify } from "../../scripts/browser-engines.mjs";

const browsers = ["chromium", "firefox", "webkit"] as const;

type BrowserName = (typeof browsers)[number];

function browserNamed(engine: string): BrowserName {
  const browser = browsers.find((each) => each === engine);
  if (browser === undefined) {
    throw new Error(`e2e.config.ts: web() drives no browser named ${engine}.`);
  }
  return browser;
}

export const playgroundEngines = Object.fromEntries(
  enginesToVerify().map((engine: string) => [engine, web({ browser: browserNamed(engine) })]),
) as Record<string, WebEngine>;
