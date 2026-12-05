import type { WebEngine } from "@e2e-dev/web";
import { enginesToVerify } from "../../scripts/browser-engines.mjs";
import { webEngine } from "../../tests/support/e2e-browser.ts";

export const playgroundEngines = Object.fromEntries(
  enginesToVerify().map((engine: string) => [engine, webEngine(engine, "e2e.config.ts")]),
) as Record<string, WebEngine>;
