import { rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { expect, test, vi } from "vite-plus/test";
import {
  engineNames,
  enginesToVerify,
  refuseLinkedBrowser,
  selectEngines,
} from "#/scripts/browser-engines.ts";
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

test.for(["chromium", "chromium_headless_shell"])(
  "a %s folder that links to another revision is refused with the install command",
  async (folder) => {
    const tree = {
      [`shipped/${folder}-1243/linux/chrome`]: "",
      "pinned/chromium-1260/linux/chrome": "",
      "pinned/firefox-1589/firefox/firefox": "",
    };
    await inTemporaryTree(tree, (root) => {
      const pinned = join(root, "pinned");
      const check = () =>
        refuseLinkedBrowser("chromium", join(pinned, "chromium-1260/linux/chrome"));
      expect(check).not.toThrow();

      const linked = join(pinned, `${folder}-1260`);
      rmSync(linked, { recursive: true, force: true });
      symlinkSync(join(root, `shipped/${folder}-1243`), linked);

      expect(check).toThrow(`is a link to ${folder}-1243`);
      expect(check).toThrow("vp exec playwright install --with-deps chromium");
    });
  },
);

test("a whole browsers folder that is a link keeps the pinned revisions", async () => {
  await inTemporaryTree({ "real/chromium-1260/linux/chrome": "" }, (root) => {
    symlinkSync(join(root, "real"), join(root, "browsers"));
    expect(() =>
      refuseLinkedBrowser("chromium", join(root, "browsers/chromium-1260/linux/chrome")),
    ).not.toThrow();
  });
});
