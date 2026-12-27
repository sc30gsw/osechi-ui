import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import type { BrowserValuePrimitive } from "../../../packages/primitives/fixtures/primitive-kinds";
import {
  linksNoStylesheet,
  notEveryStylesheetLoaded,
  opened,
  snapshotOfDocument,
  stylesheetDidNotLoad,
  stylesheetUnreadable,
} from "#/tests/support/opening.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { playgroundUrl, playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PrimitivesSection.tsx"));
const probe = "output[data-hydration-probe]";
const revealWait = { timeout: 5_000 };
const headroomCalls = '[data-case-calls="createHeadroom"]';
const lateStylesheet = 1_500;
const stylesheetTimeout = 4_000;
const foreignSheet = "http://other.example/sheet.css";
const spokeFirst = "the page spoke before its stylesheet arrived";
const documentWith = (head: string) =>
  `<!doctype html><html><head><title>A page</title>${head}</head><body><p>A page</p></body></html>`;

function missingSheet(url: string): string {
  return new URL("/missing.css", url).href;
}

function neverSheet(url: string): string {
  return new URL("/never.css", url).href;
}

function stylesheetFailures() {
  return [
    {
      what: "fails at once, saying so, on a page that links no stylesheet",
      html: documentWith(""),
      failure: linksNoStylesheet,
      said: undefined,
    },
    {
      what: "fails at once, naming it, when a stylesheet answers with an error",
      html: documentWith(`<link rel="stylesheet" href="/missing.css">`),
      failure: stylesheetDidNotLoad,
      said: /missing\.css|404/,
    },
    {
      what: "fails at once, naming it, when a stylesheet from another origin loads but cannot be read",
      html: documentWith(`<link rel="stylesheet" href="${foreignSheet}">`),
      failure: stylesheetUnreadable,
      said: undefined,
    },
    {
      what: "fails at its timeout with what the page said, when a stylesheet never arrives",
      html: documentWith(
        `<script>console.error(${JSON.stringify(spokeFirst)})</script><link rel="stylesheet" href="/never.css">`,
      ),
      failure: notEveryStylesheetLoaded,
      said: new RegExp(spokeFirst),
    },
  ] as const;
}

type Revealed = { expected: string; restore: () => Promise<unknown> };

function scrolledTo(page: Page, y: number): Promise<void> {
  return page.evaluate(
    (top) =>
      new Promise<void>((resolve) => {
        if (Math.round(window.scrollY) === top) {
          resolve();
          return;
        }
        document.addEventListener("scroll", () => resolve(), { once: true });
        window.scrollTo({ top, behavior: "instant" });
      }),
    y,
  );
}

function region(page: Page, name: string) {
  return page.locator(`[data-case-region="${name}"]`);
}

async function sized(page: Page, name: string): Promise<() => Promise<unknown>> {
  await region(page, name).evaluate((element) => {
    if (!(element instanceof HTMLElement)) return;
    Object.assign(element.style, {
      boxSizing: "border-box",
      width: "200px",
      height: "50px",
      padding: "10px",
      border: "0",
    });
  });
  return () => region(page, name).evaluate((element) => element.removeAttribute("style"));
}

const connectionValues = [
  "downlink",
  "downlinkMax",
  "effectiveType",
  "rtt",
  "saveData",
  "type",
] as const;

async function heldOffline(page: Page): Promise<Revealed> {
  const expected = await page.evaluate((names) => {
    const connection: unknown = Reflect.get(navigator, "connection");
    const values = names.map((name) => {
      if (typeof connection !== "object" || connection === null) return undefined;
      const value: unknown = Reflect.get(connection, name);
      Object.defineProperty(connection, name, { configurable: true, value });
      return value;
    });
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    window.dispatchEvent(new Event("offline"));
    return JSON.stringify([false, ...values.map((value) => value ?? "undefined")]);
  }, connectionValues);
  return {
    expected,
    restore: () =>
      page.evaluate((names) => {
        const connection: unknown = Reflect.get(navigator, "connection");
        if (typeof connection === "object" && connection !== null) {
          for (const name of names) Reflect.deleteProperty(connection, name);
        }
        Reflect.deleteProperty(navigator, "onLine");
        window.dispatchEvent(new Event("online"));
      }, connectionValues),
  };
}

function languageSet(page: Page, name: "language" | "languages", value: string | string[]) {
  return page.evaluate(
    ([property, next]) => {
      Object.defineProperty(navigator, property, { configurable: true, value: next });
      window.dispatchEvent(new Event("languagechange"));
    },
    [name, value] as const,
  );
}

function languageRestored(page: Page, name: "language" | "languages") {
  return page.evaluate((property) => {
    Reflect.deleteProperty(navigator, property);
    window.dispatchEvent(new Event("languagechange"));
  }, name);
}

async function scrolledIntoView(page: Page, name: string): Promise<Revealed> {
  await region(page, name).scrollIntoViewIfNeeded();
  return { expected: "true", restore: () => scrolledTo(page, 0) };
}

async function mouseAway(page: Page): Promise<void> {
  await page.mouse.move(0, 0);
  await scrolledTo(page, 0);
}

async function pressed(page: Page, name: string): Promise<Revealed> {
  await region(page, name).hover();
  await page.mouse.down();
  return {
    expected: "true",
    restore: async () => {
      await page.mouse.up();
      await mouseAway(page);
    },
  };
}

async function fullscreenShown(page: Page, shown: () => Element | null): Promise<Revealed> {
  await page.evaluate(`(() => {
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      get: ${shown.toString()},
    });
    document.dispatchEvent(new Event("fullscreenchange"));
  })()`);
  return {
    expected: "true",
    restore: () =>
      page.evaluate(() => {
        Reflect.deleteProperty(document, "fullscreenElement");
        document.dispatchEvent(new Event("fullscreenchange"));
      }),
  };
}

const reveal: { [K in BrowserValuePrimitive]: (page: Page) => Promise<Revealed> } = {
  createActiveElement: async (page) => {
    await page.evaluate(() => document.querySelector("h1")?.focus());
    return { expected: '"body"', restore: async () => undefined };
  },
  createBroadcastChannel: async () => ({
    expected: '[true,null,"undefined",null]',
    restore: async () => undefined,
  }),
  createBrowserLanguage: async (page) => {
    await languageSet(page, "language", "ja-JP");
    return { expected: '"ja-JP"', restore: () => languageRestored(page, "language") };
  },
  createClipboard: async () => ({ expected: "[false,null,true]", restore: async () => undefined }),
  createDocumentVisibility: async (page) => {
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    return {
      expected: '"hidden"',
      restore: () =>
        page.evaluate(() => {
          Reflect.deleteProperty(document, "visibilityState");
          document.dispatchEvent(new Event("visibilitychange"));
        }),
    };
  },
  createDrag: async (page) => {
    const shown = await pressed(page, "createDrag");
    await page.mouse.move(0, 0);
    return shown;
  },
  createElementSize: async (page) => ({
    expected: "[200,50]",
    restore: await sized(page, "createElementSize"),
  }),
  createFloatingWindow: (page) => pressed(page, "createFloatingWindow"),
  createFocusWithin: async (page) => {
    await region(page, "createFocusWithin").focus();
    return {
      expected: "true",
      restore: async () => {
        await region(page, "createFocusWithin").blur();
        await scrolledTo(page, 0);
      },
    };
  },
  createEyeDropper: async (page) => ({
    expected: await page.evaluate(() => String("EyeDropper" in window)),
    restore: async () => undefined,
  }),
  createFileDialog: async () => ({ expected: "1", restore: async () => undefined }),
  createFullscreenDocument: (page) => fullscreenShown(page, () => document.documentElement),
  createFullscreenElement: (page) =>
    fullscreenShown(page, () =>
      document.querySelector('[data-case-region="createFullscreenElement"]'),
    ),
  createHash: async (page) => {
    await page.evaluate(() => {
      window.location.hash = "revealed";
    });
    return {
      expected: '"#revealed"',
      restore: () => page.goBack().then(() => scrolledTo(page, 0)),
    };
  },
  createHeadroom: async (page) => {
    await scrolledTo(page, 0);
    await scrolledTo(page, 200);
    return { expected: "[false,0]", restore: () => scrolledTo(page, 0) };
  },
  createHover: async (page) => {
    await region(page, "createHover").hover();
    return {
      expected: "true",
      restore: async () => {
        await page.mouse.move(0, 0);
        await scrolledTo(page, 0);
      },
    };
  },
  createInViewport: (page) => scrolledIntoView(page, "createInViewport"),
  createIntersection: (page) => scrolledIntoView(page, "createIntersection"),
  createLocalStorage: async () => ({
    expected: '"called while loading"',
    restore: async () => undefined,
  }),
  createMediaQuery: async () => ({ expected: "[true,true]", restore: async () => undefined }),
  createMouse: async (page) => {
    const listening = region(page, "createMouse");
    await listening.scrollIntoViewIfNeeded();
    const box = await listening.boundingBox();
    if (box === null) throw new Error("the region of createMouse is not on the page");
    const [x, y] = [Math.round(box.x) + 30, Math.round(box.y) + 12];
    await page.mouse.move(x, y);
    return {
      expected: JSON.stringify([Math.round(x - box.x), Math.round(y - box.y)]),
      restore: () => mouseAway(page),
    };
  },
  createMousePosition: async (page) => {
    await page.mouse.move(20, 30);
    await page.mouse.move(40, 50);
    return { expected: "[40,50]", restore: () => mouseAway(page) };
  },
  createMove: (page) => pressed(page, "createMove"),
  createRadialMove: (page) => pressed(page, "createRadialMove"),
  createNetwork: heldOffline,
  createOrientation: async (page) => ({
    expected: await page.evaluate(() => {
      const orientation: unknown = Reflect.get(screen, "orientation");
      const read = (angle: number, type: string) =>
        orientation instanceof EventTarget
          ? [Reflect.get(orientation, "angle"), Reflect.get(orientation, "type")]
          : [angle, type];
      return JSON.stringify([read(0, "landscape-primary"), read(90, "portrait-primary")]);
    }),
    restore: async () => undefined,
  }),
  createOs: async (page) => ({
    expected: await page.evaluate(() => {
      if (navigator.userAgent.includes("Windows")) return '"windows"';
      return navigator.userAgent.includes("Linux") ? '"linux"' : '"macos"';
    }),
    restore: async () => undefined,
  }),
  createPreferredColorScheme: async (page) => {
    await page.emulateMedia({ colorScheme: "dark" });
    return {
      expected: '["dark","dark"]',
      restore: () => page.emulateMedia({ colorScheme: null }),
    };
  },
  createPreferredLanguages: async (page) => {
    await languageSet(page, "languages", ["ja-JP", "en"]);
    return { expected: '["ja-JP","en"]', restore: () => languageRestored(page, "languages") };
  },
  createReducedMotion: async (page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    return {
      expected: "[true,true]",
      restore: () => page.emulateMedia({ reducedMotion: null }),
    };
  },
  createResizeObserver: async (page) => ({
    expected: JSON.stringify({
      x: 10,
      y: 10,
      width: 180,
      height: 30,
      top: 10,
      left: 10,
      bottom: 40,
      right: 190,
    }),
    restore: await sized(page, "createResizeObserver"),
  }),
  createScrollDirection: async (page) => {
    await scrolledTo(page, 120);
    await scrolledTo(page, 80);
    return { expected: '"up"', restore: () => scrolledTo(page, 0) };
  },
  createScrollSpy: async (page) => {
    await scrolledTo(page, 0);
    return { expected: "[0,1,true]", restore: async () => undefined };
  },
  createScroller: async (page) => {
    const strip = region(page, "createScroller");
    await strip.evaluate((element) => {
      const content = document.createElement("div");
      content.style.width = "4000px";
      content.textContent = "wide";
      element.append(content);
      element.style.overflow = "auto";
      element.scrollLeft = 100;
    });
    return {
      expected: "[true,true,false]",
      restore: () =>
        strip.evaluate((element) => {
          element.lastElementChild?.remove();
          element.removeAttribute("style");
        }),
    };
  },
  createSessionStorage: async () => ({
    expected: '"called while loading"',
    restore: async () => undefined,
  }),
  createTextSelection: async (page) => {
    await page.evaluate(() => {
      const heading = document.querySelector("h1");
      if (heading) document.getSelection()?.selectAllChildren(heading);
    });
    return {
      expected: '"Range"',
      restore: () => page.evaluate(() => document.getSelection()?.removeAllRanges()),
    };
  },
  createTilt: async (page) => {
    await page.evaluate(() =>
      window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta: -45, gamma: 9 })),
    );
    return {
      expected: '[0.5,0.1,"deviceOrientation"]',
      restore: async () => undefined,
    };
  },
  createViewportSize: async (page) => ({
    expected: await page.evaluate(() => JSON.stringify([window.innerWidth, window.innerHeight])),
    restore: async () => undefined,
  }),
  createWindowScroll: async (page) => {
    await scrolledTo(page, 40);
    return { expected: JSON.stringify({ x: 0, y: 40 }), restore: () => scrolledTo(page, 0) };
  },
};

function line(page: Page, start: string): Promise<string | null> {
  return page.getByText(new RegExp(`^${start}: `)).textContent();
}

function decoded(markup: string): string {
  return markup
    .replace(/<!--.*?-->/gs, "")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

function shownInMarkup(html: string): Map<string, string> {
  const outputs = html.matchAll(/<output[^>]*data-case-value="([^"]+)"[^>]*>(.*?)<\/output>/gs);
  return new Map([...outputs].map(([, name, text]) => [name, decoded(text)]));
}

async function hydratedWhileScrolled(page: Page, url: string, y: number): Promise<string | null> {
  await page.setViewportSize({ width: 800, height: 600 });
  const gate: { open: () => void } = { open: () => undefined };
  const released = new Promise<void>((resolve) => {
    gate.open = resolve;
  });
  await page.route("**/*.js", async (route) => {
    await released;
    await route.continue();
  });
  try {
    await opened(page, url, "stylesheetsLoaded");
    await page.locator(headroomCalls).waitFor({ state: "attached" });
    await scrolledTo(page, y);
    gate.open();
    await page.waitForFunction(() =>
      document.querySelector("output[data-hydration-probe][data-hydrated-as]"),
    );
    await page.waitForLoadState("networkidle");
    return await page.locator(headroomCalls).textContent();
  } finally {
    gate.open();
    await page.unroute("**/*.js");
  }
}

async function scrollCommandsWhileLoading(page: Page, url: string): Promise<string[]> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.addInitScript(() => {
    const calls: string[] = [];
    const scrollTo = window.scrollTo.bind(window);
    Reflect.set(window, "scrollCommands", calls);
    window.scrollTo = (...args: [ScrollToOptions?] | [number, number]) => {
      const caller =
        document.documentElement.getAttribute("data-commands-called-from") ??
        "the component's body";
      calls.push(`${caller}: ${JSON.stringify(args)}`);
      Reflect.apply(scrollTo, window, args);
    };
  });
  await opened(page, url, "hydrated");
  return await page.evaluate((): string[] => Reflect.get(window, "scrollCommands"));
}

describe("primitives hydration", () => {
  test("after each primitive, the client claims the probe the server sent, with the server's id", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const probes = await page.locator(probe).evaluateAll((elements) =>
      elements.map((element) => ({
        after: element.getAttribute("data-after"),
        server: element.getAttribute("data-hydration-probe"),
        client: element.getAttribute("data-hydrated-as"),
      })),
    );

    expect(probes.length).toBeGreaterThan(0);
    for (const { after, server, client } of probes) {
      expect(
        client,
        `after ${after}, the client claimed the server's element with the server's id`,
      ).toBe(server);
    }
  });

  test(
    "each value its server case reads gives, while the page hydrates, what the server's markup shows",
    { tags: ["rule:playground-renders-create-export"] },
    async ({ app, hydrated, pagePath }) => {
      const url = playgroundUrl(app, pagePath);
      const html = await (await fetch(url)).text();
      const shown = shownInMarkup(html);
      const page = playwrightPage(hydrated);

      expect(shown.size).toBeGreaterThan(0);
      for (const [name, text] of shown) {
        const hydrating = await page
          .locator(`${probe}[data-after="${name}"]`)
          .getAttribute("data-read-while-hydrating");
        expect(hydrating, `${name}: what it read while the page hydrated`).toBe(text);
      }
    },
  );

  test(
    "each BrowserValue then reads the browser's value",
    { tags: ["rule:onchange-browser-value-called"] },
    async ({ hydrated }) => {
      const page = playwrightPage(hydrated);

      for (const [name, revealed] of Object.entries<(page: Page) => Promise<Revealed>>(reveal)) {
        const { expected, restore } = await revealed(page);
        try {
          await expect
            .poll(() => page.locator(`[data-case-value="${name}"]`).textContent(), revealWait)
            .toBe(expected);
        } finally {
          await restore();
        }
      }
    },
  );

  test("the primitives attached after hydration: a press inside the click-outside region does nothing and one outside counts, and a click on the listening region counts", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);

    await page.getByText("A region that counts presses outside it").click();
    expect(await line(page, "Presses outside the region")).toBe("Presses outside the region: 0");
    await page.getByRole("heading", { name: "Primitives" }).click();
    await expect
      .poll(() => line(page, "Presses outside the region"))
      .toBe("Presses outside the region: 1");
    await page.getByText("A region that counts clicks on it").click();
    await expect.poll(() => line(page, "Clicks on the region")).toBe("Clicks on the region: 1");
  });

  test(
    "while the page hydrates, a browser command called in a component's body or from the first run of an effect created before its primitive does nothing, and called from the first run of an effect created after it acts",
    { tags: ["rule:state-command-runs-whenever"] },
    async ({ app, browser, pagePath }) => {
      const url = playgroundUrl(app, pagePath);
      expect(await scrollCommandsWhileLoading(playwrightPage(browser), url)).toEqual([
        `an effect created after the primitive: ${JSON.stringify([{ behavior: "smooth" }])}`,
      ]);
    },
  );

  test("two components whose effects add to one stored count while the page hydrates both show the sum, over a reload too", async ({
    app,
    hydrated,
    pagePath,
  }) => {
    const page = playwrightPage(hydrated);
    const counted = async () => ({
      stored: await page.evaluate(() => localStorage.getItem("osechi-hydration-visits")),
      shown: await inSection(page, "primitives").getByTestId("hydration-visits").allTextContents(),
    });
    await expect.poll(counted).toEqual({ stored: "2", shown: ["2", "2"] });
    await opened(page, playgroundUrl(app, pagePath), "hydrated");
    await expect.poll(counted).toEqual({ stored: "4", shown: ["4", "4"] });
  });

  test(
    "a page that hydrates scrolled past fixedAt calls no headroom callback, and one that hydrates at the top calls onPin and onFix",
    { tags: ["rule:page-hydrates-scrolled-past"] },
    async ({ app, browser, pagePath }) => {
      const url = playgroundUrl(app, pagePath);
      const page = playwrightPage(browser);
      expect(await hydratedWhileScrolled(page, url, 400)).toBe("none");
      expect(await hydratedWhileScrolled(page, url, 0)).toBe("pin fix");
    },
  );

  test(
    "a page opened until stylesheetsLoaded has every stylesheet loaded, so a test that reads its layout reads it styled, however late the stylesheet arrives",
    { tags: ["rule:playground-test-shared-helper"] },
    async ({ app, browser, pagePath }) => {
      const url = playgroundUrl(app, pagePath);
      const page = playwrightPage(browser);
      await page.route("**/*.css", async (route) => {
        await new Promise((resolve) => setTimeout(resolve, lateStylesheet));
        await route.continue();
      });
      await opened(page, url, "stylesheetsLoaded");

      expect(
        (await snapshotOfDocument(page)).stylesheets.map(
          ({ rules }) => typeof rules === "number" && rules > 0,
        ),
      ).toEqual([true]);
    },
  );

  for (const { what, html, failure, said } of stylesheetFailures()) {
    const testOfAFailure = test.extend({
      reportsToTheConsole: async ({ platform: _platform }, use) => {
        await use(said);
      },
    });
    testOfAFailure(
      `opening until stylesheetsLoaded ${what}`,
      { tags: ["rule:opening-playground-page-until"] },
      async ({ app, browser, pagePath }) => {
        const url = playgroundUrl(app, pagePath);
        const missing = missingSheet(url);
        const never = neverSheet(url);
        const page = playwrightPage(browser);
        await page.route(url, (route) =>
          route.fulfill({
            body: html,
            contentType: "text/html",
          }),
        );
        await page.route("**/*.css", async (route) => {
          if (route.request().url() === missing) await route.fulfill({ status: 404 });
          else if (route.request().url() === foreignSheet) {
            await route.fulfill({ contentType: "text/css", body: "p { color: red; }" });
          } else await new Promise(() => undefined);
        });
        const started = performance.now();

        const opening = opened(page, url, "stylesheetsLoaded", {
          timeout: stylesheetTimeout,
          reportsToTheConsole: said,
        }).then(
          () => "",
          (error: unknown) => String(error),
        );

        expect(await opening).toContain(failure);
        if (failure === notEveryStylesheetLoaded) {
          expect(await opening).toContain(spokeFirst);
          expect(await opening).toContain(`"href":"${never}","outcome":"pending"`);
        }
        expect(performance.now() - started).toBeLessThan(
          failure === notEveryStylesheetLoaded ? stylesheetTimeout * 2 : stylesheetTimeout,
        );
      },
    );
  }
});
