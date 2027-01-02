import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { chromium } from "playwright";
import { expect, test, vi } from "vite-plus/test";
import { engineNames, enginesToVerify, selectEngines } from "#/scripts/browser-engines.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const everyEngineInstalled = [...engineNames];

test("a job that names its engines verifies those and no others, and a job that names none verifies every installed engine", () => {
  const select = (named: string[], installed = everyEngineInstalled) =>
    selectEngines({ named, installed, everyWantedEngineIsRequired: false });

  expect(select(["firefox"])).toEqual(["firefox"]);
  expect(select(["webkit", "chromium"])).toEqual(["chromium", "webkit"]);
  expect(select([])).toEqual(engineNames);
  expect(select([], ["chromium"])).toEqual(["chromium"]);
  expect(select(["firefox", "webkit"], ["chromium", "webkit"])).toEqual(["webkit"]);
});

test("an engine the project does not verify is refused", () => {
  expect(() =>
    selectEngines({
      named: ["firefox", "opera"],
      installed: [],
      everyWantedEngineIsRequired: false,
    }),
  ).toThrow('"opera" is not a browser engine');
});

test(
  "in CI a job that names only firefox needs only firefox installed, while a job that names none fails for each engine that is missing",
  { tags: ["rule:component-primitive-behaves"] },
  () => {
    expect(
      selectEngines({
        named: ["firefox"],
        installed: ["firefox"],
        everyWantedEngineIsRequired: true,
      }),
    ).toEqual(["firefox"]);
    expect(() =>
      selectEngines({ named: [], installed: ["firefox"], everyWantedEngineIsRequired: true }),
    ).toThrow("No Playwright browser is installed for: chromium, webkit");
    expect(() =>
      selectEngines({
        named: ["firefox"],
        installed: ["chromium"],
        everyWantedEngineIsRequired: true,
      }),
    ).toThrow("No Playwright browser is installed for: firefox");
  },
);

test("with no engine installed that a job wants, a local run fails and names the install command", () => {
  expect(() =>
    selectEngines({
      named: ["webkit"],
      installed: ["chromium"],
      everyWantedEngineIsRequired: false,
    }),
  ).toThrow("vp exec playwright install --with-deps webkit");
});

test("enginesToVerify reads the engines a job names from OSECHI_ENGINES, trimmed of white space", () => {
  vi.stubEnv("OSECHI_ENGINES", "\n chromium ");

  try {
    expect(enginesToVerify()).toEqual(["chromium"]);
  } finally {
    vi.unstubAllEnvs();
  }
});

const chromiumUnder = (root: string) => {
  const inside = /^(.*)[\\/]([^\\/]+-\d+[\\/].*)$/.exec(chromium.executablePath())?.[2];
  return join(root, String(inside));
};

const enginesWithBrowsersIn = (browsers: string) =>
  spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `import { enginesToVerify } from ${JSON.stringify(new URL("../scripts/browser-engines.ts", import.meta.url).href)};
      console.log(enginesToVerify().join());`,
    ],
    {
      encoding: "utf8",
      env: { ...process.env, OSECHI_ENGINES: "chromium", PLAYWRIGHT_BROWSERS_PATH: browsers },
    },
  );

test("a run stops and names each pinned folder that links to another revision, with the install command", async () => {
  await inTemporaryTree({ "shipped/readme": "" }, (root) => {
    const executable = chromiumUnder(join(root, "pinned"));
    mkdirSync(dirname(executable), { recursive: true });
    writeFileSync(executable, "");
    expect(enginesWithBrowsersIn(join(root, "pinned")).stdout.trim()).toBe("chromium");

    const revision = /-\d+(?=[\\/])/.exec(executable.slice(root.length))?.[0] ?? "";
    const shell = `chromium_headless_shell${revision}`;
    symlinkSync(join(root, "shipped/chromium_headless_shell-1243"), join(root, "pinned", shell));
    const pinned = `chromium${revision}`;
    renameSync(join(root, "pinned", pinned), join(root, "shipped/chromium-1243"));
    symlinkSync(join(root, "shipped/chromium-1243"), join(root, "pinned", pinned));

    const { status, stderr } = enginesWithBrowsersIn(join(root, "pinned"));
    expect(status).not.toBe(0);
    expect(stderr).toContain(`${pinned} is a link to chromium-1243`);
    expect(stderr).toContain(`${shell} is a link to chromium_headless_shell-1243`);
    expect(stderr).toContain("vp exec playwright install --with-deps chromium");
  });
});

test("a link to the same revision, for the whole browsers folder or for one browser, is taken", async () => {
  await inTemporaryTree({ "real/readme": "", "linked/readme": "" }, (root) => {
    const executable = chromiumUnder(join(root, "real"));
    mkdirSync(dirname(executable), { recursive: true });
    writeFileSync(executable, "");
    symlinkSync(join(root, "real"), join(root, "browsers"));
    const [pinned = ""] = readdirSync(join(root, "real")).filter((name) => name !== "readme");
    symlinkSync(join(root, "real", pinned), join(root, "linked", pinned));

    expect(enginesWithBrowsersIn(join(root, "browsers")).stdout.trim()).toBe("chromium");
    expect(enginesWithBrowsersIn(join(root, "linked")).stdout.trim()).toBe("chromium");
  });
});
