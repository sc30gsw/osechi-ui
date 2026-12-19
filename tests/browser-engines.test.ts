import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { browserType, engineNames, enginesToVerify } from "#/scripts/browser-engines.mjs";
import { repositoryRoot } from "#/tests/support/workspace.ts";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("a job that names its engine in OSECHI_ENGINES verifies that engine alone, and a job that names none verifies every installed engine", () => {
  vi.stubEnv("OSECHI_ENGINES", "firefox");

  expect(enginesToVerify()).toEqual(["firefox"]);

  vi.stubEnv("OSECHI_ENGINES", "webkit chromium");

  expect(enginesToVerify()).toEqual(["chromium", "webkit"]);

  vi.stubEnv("OSECHI_ENGINES", "");

  expect(enginesToVerify()).toEqual(engineNames);
});

test("an engine named in OSECHI_ENGINES that the project does not verify is refused", () => {
  vi.stubEnv("OSECHI_ENGINES", "firefox opera");

  expect(() => enginesToVerify()).toThrow('"opera" is not a browser engine');
});

function runWithOnlyFirefoxInstalled(environment: Record<string, string>) {
  const engineDirectory = dirname(dirname(browserType("firefox").executablePath()));
  const installed = mkdtempSync(join(tmpdir(), "osechi-engines-"));
  try {
    symlinkSync(engineDirectory, join(installed, basename(engineDirectory)));
    const { OSECHI_ENGINES: _, CI: __, ...inherited } = process.env;
    return spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "--eval",
        'import { enginesToVerify } from "./scripts/browser-engines.mjs"; console.log(JSON.stringify(enginesToVerify()));',
      ],
      {
        cwd: repositoryRoot,
        encoding: "utf8",
        env: { ...inherited, PLAYWRIGHT_BROWSERS_PATH: installed, ...environment },
      },
    );
  } finally {
    rmSync(installed, { recursive: true, force: true });
  }
}

test("in CI a job that names only firefox runs with only firefox installed, while a job that names every engine fails for the ones that are missing", () => {
  const onlyFirefox = runWithOnlyFirefoxInstalled({ CI: "1", OSECHI_ENGINES: "firefox" });

  expect(onlyFirefox.stderr).toBe("");
  expect(JSON.parse(onlyFirefox.stdout)).toEqual(["firefox"]);

  const everyEngine = runWithOnlyFirefoxInstalled({ CI: "1" });

  expect(everyEngine.status).not.toBe(0);
  expect(everyEngine.stderr).toContain("No Playwright browser is installed for: chromium, webkit");
});
