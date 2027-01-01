import { existsSync, readdirSync, realpathSync } from "node:fs";
import { basename, join } from "node:path";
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

export function refuseLinkedBrowser(name: EngineName, executable: string): void {
  const found = /^(.*)[\\/][^\\/]+(-\d+)[\\/]/.exec(executable);
  if (found === null) return;
  const [, browsers = "", revision = ""] = found;
  for (const pinned of readdirSync(browsers).filter((folder) => folder.endsWith(revision))) {
    const real = basename(realpathSync(join(browsers, pinned)));
    if (real === pinned) continue;
    throw new Error(
      `${join(browsers, pinned)} is a link to ${real}, which is not the ${name} that Playwright pins, so its results say nothing about this project. Remove the link and run \`vp exec playwright install --with-deps ${name}\`.`,
    );
  }
}

export function enginesToVerify(): EngineName[] {
  const wanted = selectEngines({
    named: (process.env.OSECHI_ENGINES ?? "").split(/\s+/).filter(Boolean),
    installed: installedEngines(),
    everyWantedEngineIsRequired: Boolean(process.env.CI),
  });
  for (const name of wanted) refuseLinkedBrowser(name, browserType(name).executablePath());
  return wanted;
}
