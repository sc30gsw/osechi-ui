import { existsSync } from "node:fs";
import { chromium, firefox, webkit } from "playwright";

const engines = { chromium, firefox, webkit };

export const engineNames = Object.keys(engines);

export function browserType(name) {
  if (!engineNames.includes(name)) {
    throw new Error(
      `"${name}" is not a browser engine this project verifies. Use one of: ${engineNames.join(", ")}.`,
    );
  }
  return engines[name];
}

function installedEngines() {
  return engineNames.filter((name) => existsSync(browserType(name).executablePath()));
}

export function selectEngines({ named, installed, everyWantedEngineIsRequired }) {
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

export function enginesToVerify() {
  return selectEngines({
    named: (process.env.OSECHI_ENGINES ?? "").split(/\s+/).filter(Boolean),
    installed: installedEngines(),
    everyWantedEngineIsRequired: Boolean(process.env.CI),
  });
}
