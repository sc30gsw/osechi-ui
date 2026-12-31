import { existsSync } from "node:fs";
import { type BrowserType, chromium, firefox, webkit } from "playwright";

const engines = { chromium, firefox, webkit };

type EngineName = keyof typeof engines;

function isEngineName(name: string): name is EngineName {
  return Object.hasOwn(engines, name);
}

export const engineNames = Object.keys(engines).filter(isEngineName);

export function browserType(name: string): BrowserType {
  if (!isEngineName(name)) {
    throw new Error(
      `"${name}" is not a browser engine this project verifies. Use one of: ${engineNames.join(", ")}.`,
    );
  }
  return engines[name];
}

function installedEngines(): EngineName[] {
  return engineNames.filter((name) => existsSync(browserType(name).executablePath()));
}

type Selection = {
  readonly named: readonly string[];
  readonly installed: readonly string[];
  readonly everyWantedEngineIsRequired: boolean;
};

export function selectEngines({
  named,
  installed,
  everyWantedEngineIsRequired,
}: Selection): EngineName[] {
  for (const name of named) browserType(name);
  const wanted = engineNames.filter((name) => named.length === 0 || named.includes(name));
  const present = wanted.filter((name) => installed.includes(name));
  const missing = wanted.filter((name) => !present.includes(name));
  if (present.length === 0 || (everyWantedEngineIsRequired && missing.length > 0)) {
    throw new Error(
      `No Playwright browser is installed for: ${missing.join(", ")}. Run \`vp exec playwright install --with-deps ${missing.join(" ")}\`.`,
    );
  }
  return present;
}

export function enginesToVerify(): EngineName[] {
  return selectEngines({
    named: (process.env.OSECHI_ENGINES ?? "").split(/\s+/).filter(Boolean),
    installed: installedEngines(),
    everyWantedEngineIsRequired: Boolean(process.env.CI),
  });
}
