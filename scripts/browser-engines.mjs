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

function enginesNamedByTheJob() {
  const named = (process.env.OSECHI_ENGINES ?? "").split(/\s+/).filter(Boolean);
  for (const name of named) browserType(name);
  return named.length === 0 ? engineNames : engineNames.filter((name) => named.includes(name));
}

export function enginesToVerify() {
  const wanted = enginesNamedByTheJob();
  const installed = installedEngines().filter((name) => wanted.includes(name));
  const missing = wanted.filter((name) => !installed.includes(name));
  const everyWantedEngineIsRequired = Boolean(process.env.CI);
  if (installed.length === 0 || (everyWantedEngineIsRequired && missing.length > 0)) {
    throw new Error(
      `No Playwright browser is installed for: ${missing.join(", ")}. Run \`vp exec playwright install --with-deps ${missing.join(" ")}\`.`,
    );
  }
  return installed;
}
