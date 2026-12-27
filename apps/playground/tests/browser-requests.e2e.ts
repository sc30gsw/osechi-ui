import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { opened } from "#/tests/support/opening.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/BrowserRequestsSection.tsx"));

const sectionId = "browser-requests";

function fileNamed(name: string) {
  return { name, mimeType: "text/plain", buffer: Buffer.from(name) };
}

describe("the hooks that ask the browser for something, on a freshly hydrated page", () => {
  test("createClipboard shows a copy for its timeout, and why the browser refused one", async ({
    browser,
    hydrated,
  }) => {
    const name = "createClipboard";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const button = section.getByRole("button", { name: /^(Copy the link|Copied)$/ });
    const error = section.getByRole("status", { name: "Copy error", exact: true });
    await page.evaluate(() => {
      const answers = [
        async () => undefined,
        async () => {
          throw new Error("The browser refused the copy.");
        },
      ];
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => answers.shift()?.() },
      });
    });

    await caption(browser, name, "Before: the button says Copy the link.");
    await button.click();
    await expect.poll(() => button.textContent()).toBe("Copied");
    await caption(browser, name, "After a click: the copy landed, and it says Copied.");
    await expect.poll(() => button.textContent(), { timeout: 8000 }).toBe("Copy the link");
    await caption(browser, name, "4 seconds after the copy: it says Copy the link again.");
    await button.click();
    await expect.poll(() => error.textContent()).toBe("The browser refused the copy.");
    await caption(browser, name, "The browser refuses the next copy: the error says why.");
    await section.getByRole("button", { name: "Clear the copy", exact: true }).click();
    await expect.poll(() => error.textContent()).toBe("none");
    await caption(browser, name, "After Clear the copy: there is no error.");
  });

  test("createClipboard writes the browser's own clipboard, and a paste gives the text back", async ({
    browser,
    hydrated,
  }) => {
    const name = "createClipboard";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    if (browser.name === "chromium") {
      await page.context().grantPermissions(["clipboard-write"]);
    }
    await page.evaluate((id) => {
      const field = document.createElement("textarea");
      field.setAttribute("aria-label", "Pasted text");
      document.getElementById(id)?.append(field);
    }, sectionId);
    const field = section.getByRole("textbox", { name: "Pasted text", exact: true });

    await caption(browser, name, "Before: the field is empty.");
    await section.getByRole("button", { name: "Copy the link", exact: true }).click();
    await section.getByRole("button", { name: "Copied", exact: true }).waitFor();
    expect(
      await section.getByRole("status", { name: "Copy error", exact: true }).textContent(),
    ).toBe("none");
    await field.press("ControlOrMeta+V");
    await expect.poll(() => field.inputValue()).toBe("https://example.com/shared");
    await caption(browser, name, "After a copy and a paste: the field holds the link.");
  });

  test("createClipboard copies a picture to the browser's own clipboard, and a paste gives the picture back", async ({
    browser,
    hydrated,
  }) => {
    const name = "createClipboard";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    if (browser.name === "chromium") {
      await page.context().grantPermissions(["clipboard-write"]);
    }
    const readout = (label: string) => section.getByRole("status", { name: label, exact: true });
    await expect.poll(() => readout("Copies pictures").textContent()).toBe("yes");
    await page.evaluate((id) => {
      const field = document.createElement("textarea");
      field.setAttribute("aria-label", "Paste here");
      field.addEventListener("paste", async (event) => {
        event.preventDefault();
        const [file] = event.clipboardData?.files ?? [];
        if (!file) return;
        const { width, height } = await createImageBitmap(file);
        field.value = `${file.type}, ${width} by ${height}`;
      });
      document.getElementById(id)?.append(field);
    }, sectionId);
    const field = section.getByRole("textbox", { name: "Paste here", exact: true });

    await caption(browser, name, "Before: the button says Copy the picture.");
    await section.getByRole("button", { name: "Copy the picture", exact: true }).click();
    await section.getByRole("button", { name: "Picture copied", exact: true }).waitFor();
    expect(await readout("Picture error").textContent()).toBe("none");
    await field.press("ControlOrMeta+V");
    await expect.poll(() => field.inputValue()).toBe("image/png, 96 by 48");
    await caption(browser, name, "After a copy and a paste: the page got a picture of 96 by 48.");
  });

  test("createClipboard turns the picture's button off in a browser that copies only text", async ({
    app,
    browser,
    hydrated,
  }) => {
    const name = "createClipboard";
    const page = playwrightPage(hydrated);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async () => undefined },
      });
    });
    const address = page.url();
    await opened(page, "about:blank", "load");
    await openHydrated(app, browser, address);
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);
    const readout = section.getByRole("status", { name: "Copies pictures", exact: true });
    await caption(browser, name, "Before a copy: this browser copies only text.");
    expect(await readout.textContent()).toBe("no");
    expect(
      await section.getByRole("button", { name: "Copy the picture", exact: true }).isEnabled(),
    ).toBe(false);
    await section.getByRole("button", { name: "Copy the link", exact: true }).click();
    await section.getByRole("button", { name: "Copied", exact: true }).waitFor();
    await caption(browser, name, "After Copy the link: text still copies.");
  });

  test("createEyeDropper gives the colour the user picks", async ({ browser, hydrated }) => {
    const name = "createEyeDropper";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const button = section.getByRole("button", { name: "Pick a colour", exact: true });
    const picked = section.getByTestId("picked-colour");
    const supported = await page.evaluate(() => "EyeDropper" in window);
    await expect.poll(() => button.isEnabled()).toBe(supported);
    await caption(
      browser,
      name,
      supported
        ? "This browser can pick a colour: the button is on."
        : "This browser cannot pick a colour: the button is off.",
    );
    if (!supported) return;
    await page.evaluate(() => {
      class PickedAtOnce {
        open = async () => ({ sRGBHex: "#c2410c" });
      }
      Object.defineProperty(window, "EyeDropper", { configurable: true, value: PickedAtOnce });
    });
    await button.click();
    await expect.poll(() => picked.textContent()).toBe("#c2410c");
    await caption(browser, name, "The user picks an orange: the page shows #c2410c.");
  });

  test("createFileDialog opens the browser's dialog, gives the files picked and clears them", async ({
    browser,
    hydrated,
  }) => {
    const name = "createFileDialog";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const chosen = section.getByTestId("picked-names");
    const choose = async (names: readonly string[]) => {
      const opened = page.waitForEvent("filechooser");
      await section.getByRole("button", { name: "Choose files", exact: true }).click();
      const dialog = await opened;
      await dialog.setFiles(names.map(fileNamed));
      return dialog.isMultiple();
    };

    await caption(browser, name, "Before: no file is chosen.");
    expect(await choose(["menu.txt", "guests.txt"])).toBe(true);
    await expect.poll(() => chosen.textContent()).toBe("menu.txt, guests.txt");
    await caption(browser, name, "After a pick of two files: the page lists both.");
    await section.getByLabel("multiple", { exact: true }).uncheck();
    expect(await choose(["menu.txt"])).toBe(false);
    await expect.poll(() => chosen.textContent()).toBe("menu.txt");
    await caption(browser, name, "With multiple off, a second pick replaces the files with one.");
    await section.getByRole("button", { name: "Clear the files", exact: true }).click();
    await expect.poll(() => chosen.textContent()).toBe("none");
    await caption(browser, name, "After Clear the files: no file is chosen.");
  });

  test("createFullscreenElement shows its element fullscreen and leaves again, and the page's own toggle leaves it off", async ({
    browser,
    hydrated,
  }) => {
    const name = "createFullscreenElement and createFullscreenDocument";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const picture = section.getByRole("button", { name: /^(Enlarge|Shrink) the picture$/ });
    const whole = section.getByRole("button", {
      name: /^(Show the page fullscreen|Leave fullscreen)$/,
    });

    await caption(browser, name, "Before: nothing is fullscreen.");
    await picture.click();
    await expect.poll(() => picture.textContent()).toBe("Shrink the picture");
    expect(await whole.textContent()).toBe("Show the page fullscreen");
    await caption(browser, name, "After Enlarge the picture: only the picture is fullscreen.");
    await picture.click();
    await expect.poll(() => picture.textContent()).toBe("Enlarge the picture");
    await caption(browser, name, "After Shrink the picture: nothing is fullscreen.");
    await whole.click();
    await expect.poll(() => whole.textContent()).toBe("Leave fullscreen");
    expect(await picture.textContent()).toBe("Enlarge the picture");
    await caption(browser, name, "The page's own button: the whole page is fullscreen.");
    await whole.click();
    await expect.poll(() => whole.textContent()).toBe("Show the page fullscreen");
    await caption(browser, name, "After Leave fullscreen: the page is as it was.");
  });
});
