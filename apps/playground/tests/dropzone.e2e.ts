import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/DropzoneSection.tsx"));

interface GivenFile {
  name: string;
  type: string;
}

const photo: GivenFile = { name: "photo.png", type: "image/png" };
const letter: GivenFile = { name: "letter.txt", type: "text/plain" };

function drag(target: Locator, steps: readonly string[], files: readonly GivenFile[]) {
  return target.evaluate(
    (element, given) => {
      const dataTransfer = new DataTransfer();
      for (const { name, type } of given.files) {
        dataTransfer.items.add(new File(["file"], name, { type }));
      }
      for (const step of given.steps) {
        element.dispatchEvent(
          new DragEvent(step, { bubbles: true, cancelable: true, composed: true, dataTransfer }),
        );
      }
    },
    { steps, files },
  );
}

describe("Dropzone in a freshly hydrated page", () => {
  test("files that are dragged, dropped or picked reach the page, and each setting changes the dropzone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "dropzone", "Dropzone");
    const page = playwrightPage(hydrated);
    const section = inSection(page, "dropzone");
    const zone = section.getByTestId("dropzone-live");
    const added = section.getByTestId("dropzone-added");
    const refused = section.getByTestId("dropzone-refused");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const shows = (text: string) => zone.getByText(text, { exact: true }).waitFor();
    const over = ["dragenter", "dragover"];
    const colour = () => zone.evaluate((element) => getComputedStyle(element).backgroundColor);

    await caption(browser, "Dropzone", "Idle: no drag. It asks for files.");
    await shows("Drag files here, or press to pick them");
    const idle = await colour();

    await drag(zone, over, [photo]);
    await caption(browser, "Dropzone", "Accept: a file is over it. Text and colour change.");
    await shows("Drop to add the files");
    await expect.poll(colour).not.toBe(idle);

    await drag(zone, ["drop"], [photo]);
    await added.getByText("Added: photo.png", { exact: true }).waitFor();
    await caption(browser, "Dropzone", "Drop: the file is added, and the dropzone is idle again.");
    await shows("Drag files here, or press to pick them");

    await caption(browser, "Dropzone", "Images only: before (off). A text file is added.");
    await drag(zone, [...over, "drop"], [letter]);
    await added.getByText("Added: letter.txt", { exact: true }).waitFor();
    await toggle("Images only");
    await drag(zone, over, [letter]);
    await caption(browser, "Dropzone", "Images only: after (on). A text file is refused.");
    await shows("These files cannot be added");
    await drag(zone, ["drop"], [letter]);
    await refused.getByText(/^Refused: letter\.txt \(/).waitFor();
    await toggle("Images only");

    await caption(browser, "Dropzone", "One file at most: before (off). Two files are added.");
    await drag(zone, [...over, "drop"], [photo, letter]);
    await added.getByText("Added: photo.png, letter.txt", { exact: true }).waitFor();
    await toggle("One file at most");
    await drag(zone, [...over, "drop"], [photo, letter]);
    await caption(browser, "Dropzone", "One file at most: after (on). The second file is refused.");
    await refused.getByText("Refused: letter.txt (Too many files)", { exact: true }).waitFor();
    expect(await added.textContent()).toBe("Added: photo.png");
    await toggle("One file at most");

    await caption(browser, "Dropzone", "Press Enter on it: the file dialog opens.");
    const dialog = page.waitForEvent("filechooser");
    await zone.focus();
    await page.keyboard.press("Enter");
    await (
      await dialog
    ).setFiles({
      name: "picked.png",
      mimeType: "image/png",
      buffer: Buffer.from("file"),
    });
    await added.getByText("Added: picked.png", { exact: true }).waitFor();
    await caption(browser, "Dropzone", "The picked file is added.");

    await caption(browser, "Dropzone", "Filled colours: before (off). The drag colour is soft.");
    await drag(zone, over, [photo]);
    expect(await zone.getAttribute("data-variant")).toBe("light");
    await toggle("Filled colours");
    await caption(browser, "Dropzone", "Filled colours: after (on). The drag colour is strong.");
    expect(await zone.getAttribute("data-variant")).toBe("filled");
    await drag(zone, ["dragleave"], [photo]);

    await caption(browser, "Dropzone", "Loading: before (off). No loader.");
    const loader = zone.getByRole("status", { name: "Loading", exact: true });
    expect(await loader.count()).toBe(0);
    await toggle("Loading");
    await loader.waitFor();
    await caption(browser, "Dropzone", "Loading: after (on). A loader covers it.");
    await drag(zone, [...over, "drop"], [photo]);
    expect(await added.textContent()).toBe("Added: picked.png");
    await toggle("Loading");

    const bar = zone.getByRole("progressbar", { name: "Upload progress", exact: true });
    await caption(browser, "Dropzone", "Uploading: before (off). No bar.");
    expect(await bar.count()).toBe(0);
    await toggle("Uploading");
    await shows("Uploading the files");
    expect(await bar.getAttribute("aria-valuenow")).toBe("40");
    await caption(browser, "Dropzone", "Uploading: after (on). A bar shows 40 percent.");
    await drag(zone, [...over, "drop"], [photo]);
    expect(await added.textContent()).toBe("Added: picked.png");
    await toggle("Uploading");

    await toggle("Disabled");
    await caption(browser, "Dropzone", "Disabled: after (on). It takes no file and no focus.");
    expect(await zone.getAttribute("tabindex")).toBeNull();
    await drag(zone, [...over, "drop"], [photo]);
    expect(await added.textContent()).toBe("Added: picked.png");
    await toggle("Disabled");
  });

  test("a full-screen dropzone covers the page while files are dragged over it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "dropzone", "Dropzone.FullScreen", [
      ".osechi-DropzoneFullScreen-root",
      "[data-portal]",
    ]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "dropzone");
    const cover = inSection(page, "dropzone-cover");

    await section.getByRole("button", { name: "Cover the page", exact: true }).click();
    await caption(browser, "Dropzone.FullScreen", "No drag: the cover is hidden.");
    await expect.poll(() => cover.isVisible()).toBe(false);

    await drag(section, ["dragenter", "dragover"], [photo]);
    await cover.getByText("Drop the files anywhere", { exact: true }).waitFor();
    await caption(browser, "Dropzone.FullScreen", "A file is over the page: the cover shows.");

    await drag(cover, ["drop"], [photo]);
    await section
      .getByTestId("dropzone-added")
      .getByText("Added: photo.png", { exact: true })
      .waitFor();
    await expect.poll(() => cover.isVisible()).toBe(false);
    await caption(browser, "Dropzone.FullScreen", "Drop: the file is added, the cover hides.");
  });
});
