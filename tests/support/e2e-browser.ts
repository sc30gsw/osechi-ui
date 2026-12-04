import { web, type WebEngine } from "@e2e-dev/web";

const browsers = ["chromium", "firefox", "webkit"] as const;

type BrowserName = (typeof browsers)[number];

export function webEngine(engine: string, config: string): WebEngine {
  const browser = browsers.find((each): each is BrowserName => each === engine);
  if (browser === undefined) {
    throw new Error(`${config}: web() drives no browser named ${engine}.`);
  }
  return web({ browser });
}
