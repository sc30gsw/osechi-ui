import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { takeStill } from "#/tests/support/case-still.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { opened } from "#/tests/support/opening.ts";
import { isRecording } from "#/tests/support/recording.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/BadgeSection.tsx"));

const restArrivesAfter = 4000;

test("in Chromium, which records the videos, a still shows a page that waits for the rest of its response before the rest arrives", async ({
  hydrated,
}) => {
  const server = createServer((_, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.write('<!doctype html><section id="waiting"><h2>Waiting</h2></section>');
    setTimeout(() => response.end("<p>The rest</p>"), restArrivesAfter);
  }).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const page = playwrightPage(hydrated);
    const { port } = server.address() as AddressInfo;
    await opened(page, `http://127.0.0.1:${port}`, "commit");
    const waiting = inSection(page, "waiting");
    await waiting.waitFor();
    await focusOn(hydrated, "waiting", "Waiting");

    const still = { image: "waiting", parts: [waiting] };

    await caption(hydrated, "Waiting", "残りが届く前：見出しだけがある。", still);
    if (!isRecording()) await takeStill(hydrated, "recording-caption", still);

    expect(await page.evaluate(() => document.readyState)).toBe(
      hydrated.name === "chromium" ? "loading" : "complete",
    );
    await page.waitForLoadState("load");
    await caption(hydrated, "Waiting", "残りが届いた後：見出しの下に文が増えた。", still);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
