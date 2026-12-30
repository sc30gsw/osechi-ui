import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { clearFrames, takeStill } from "#/tests/support/case-still.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { opened } from "#/tests/support/opening.ts";
import { manuallyOpenedTest as test } from "#/tests/support/e2e-playground.ts";

const longerThanAStillTakes = 4000;
const enoughForWebKitToShow = 4096;

test("in Chromium, which records the videos, a still shows a page that waits for the rest of its response before the rest arrives", async ({
  browser,
}) => {
  let sendTheRest = () => {};
  const server = createServer((_, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.write(
      '<!doctype html><section id="waiting"><h2>Waiting</h2></section>'.padEnd(
        enoughForWebKitToShow,
      ),
    );
    sendTheRest = () => response.end("<p>The rest</p>");
  }).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    await browser.goto("about:blank");
    const page = playwrightPage(browser);
    await opened(page, `http://127.0.0.1:${port}`, "commit");
    const waiting = inSection(page, "waiting");
    await waiting.waitFor();
    await focusOn(browser, "waiting", "Waiting");
    const still = { image: "waiting", parts: [waiting] };

    await caption(browser, "Waiting", "残りが届く前：見出しだけがある。");
    const restArrives = setTimeout(sendTheRest, longerThanAStillTakes);
    await takeStill(browser, "recording-caption", still);
    if (browser.name === "chromium") {
      expect(await page.evaluate(() => document.readyState)).toBe("loading");
    }
    clearTimeout(restArrives);
    await clearFrames(browser);

    sendTheRest();
    await page.waitForLoadState("load");
    await caption(browser, "Waiting", "残りが届いた後：見出しの下に文が増えた。", still);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
