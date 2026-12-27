import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dropzoneSettingsId } from "#/src/sections/dropzone-settings-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { drag, type GivenFile } from "#/tests/support/dragging.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/DropzoneSettingsSection.tsx"));

const photo: GivenFile = { name: "photo.png", type: "image/png" };
const other: GivenFile = { name: "other.png", type: "image/png" };
const report: GivenFile = { name: "report.pdf", type: "application/pdf" };

const over = ["dragenter", "dragover"];

const square = (name: string, colour: string) => ({
  name,
  mimeType: "image/svg+xml",
  buffer: Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="${colour}"/></svg>`,
  ),
});

describe("the Dropzone settings in a freshly hydrated page", () => {
  test("pictures that are picked show under the dropzone, and other files are refused with a reason", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dropzoneSettingsId, "Dropzone");
    const page = playwrightPage(hydrated);
    const section = inSection(page, dropzoneSettingsId);
    const zone = section.getByTestId("dropzone-pictures");
    const message = () => section.getByTestId("dropzone-pictures-message").textContent();
    const pictures = section
      .getByRole("group", { name: "Added pictures", exact: true })
      .getByRole("img");
    const pick = async (...files: ReturnType<typeof square>[]) => {
      const dialog = page.waitForEvent("filechooser");
      await section.getByRole("button", { name: "Choose pictures", exact: true }).click();
      await (await dialog).setFiles(files);
    };

    await caption(
      browser,
      "Dropzone",
      "Before: no picture. A button of the page opens the dialog.",
    );
    await pick(square("blue.svg", "#0b5fae"), square("green.svg", "#0f6b4f"));
    await expect.poll(message).toBe("Added 2");
    await expect
      .poll(() =>
        pictures.evaluateAll((all) =>
          all.map((picture) => picture instanceof HTMLImageElement && picture.naturalWidth > 0),
        ),
      )
      .toEqual([true, true]);
    await caption(browser, "Dropzone", "After: both pictures show.");

    await drag(zone, over, [report]);
    await zone.getByText("Only pictures can be shown", { exact: true }).waitFor();
    await caption(browser, "Dropzone", "A PDF file is over it: orange, and a text that says no.");
    await drag(zone, ["drop"], [report]);
    await expect.poll(message).toMatch(/^Refused: report\.pdf \(/);

    await pick({ ...square("empty.svg", "none"), buffer: Buffer.alloc(0) });
    await expect.poll(message).toBe("Refused: empty.svg (The file is empty)");
    await caption(browser, "Dropzone", "An empty file: refused by a rule of the page.");
    expect(await pictures.count()).toBe(2);

    await section.getByRole("button", { name: "Remove the pictures", exact: true }).click();
    await expect.poll(() => pictures.count()).toBe(0);
  });

  test("each setting of a dropzone changes what it takes", async ({ browser, hydrated }) => {
    await focusOn(browser, dropzoneSettingsId, "Dropzone");
    const page = playwrightPage(hydrated);
    const section = inSection(page, dropzoneSettingsId);
    const zone = section.getByTestId("kind-live");
    const told = section.getByTestId("kind-report");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const reads = (text: string | RegExp) => expect.poll(() => told.textContent()).toMatch(text);
    const drop = (...files: GivenFile[]) => drag(zone, [...over, "drop"], files);
    const opensADialog = async (act: () => Promise<void>) => {
      const dialog = page.waitForEvent("filechooser", { timeout: 1000 }).then(
        () => true,
        () => false,
      );
      await act();
      return dialog;
    };

    await drop(photo, other);
    await reads(/^Added: photo\.png, other\.png\. Drags the page heard: 1\./);
    await caption(browser, "Dropzone", "Two images are added.");

    await section
      .getByRole("combobox", { name: "Files to take", exact: true })
      .selectOption("PDF files");
    await drop(photo);
    await reads(/^Added: photo\.png, other\.png\./);
    await drop(report);
    await reads(/^Added: report\.pdf\. Drags the page heard: 3\./);
    await caption(browser, "Dropzone", "PDF files: the image is refused, the PDF file is added.");
    await section
      .getByRole("combobox", { name: "Files to take", exact: true })
      .selectOption("Images");

    await toggle("Drags reach the page");
    await toggle("Several files at once");
    await drop(photo, other);
    await reads(/^Added: photo\.png\. Drags the page heard: 3\./);
    await caption(browser, "Dropzone", "One file at a time, and the page hears no drag.");

    await toggle("Renamed by the app");
    await drop(other);
    await reads(/^Added: my-other\.png\./);
    await caption(browser, "Dropzone", "Renamed by the app: the page gets the new name.");

    await toggle("Takes drags");
    await drop(photo);
    await reads(/^Added: my-other\.png\./);
    await toggle("Takes drags");

    expect(await opensADialog(() => zone.click())).toBe(true);
    await toggle("Press opens the dialog");
    expect(await opensADialog(() => zone.click())).toBe(false);
    await toggle("Keys open the dialog");
    expect(await zone.getAttribute("tabindex")).toBeNull();
    await toggle("Keys open the dialog");
    await caption(browser, "Dropzone", "A press opens no dialog, but the Enter key does.");
    const opened = await opensADialog(async () => {
      await zone.focus();
      await page.keyboard.press("Enter");
    });
    expect(opened).toBe(true);

    await toggle("Comes with focus");
    await expect
      .poll(() => zone.evaluate((element) => element === document.activeElement))
      .toBe(true);
    await caption(browser, "Dropzone", "Comes with focus: the new dropzone has it.");

    await toggle("Loading dots");
    await zone.getByRole("status", { name: "Loading", exact: true }).waitFor();
    await caption(browser, "Dropzone", "Loading dots cover it.");
    await toggle("Loading dots");

    await toggle("Covers this box only");
    const cover = inSection(page, "kind-cover");
    await drag(section, over, [photo]);
    await expect.poll(() => cover.isVisible()).toBe(true);
    const around = section.getByTestId("dropzone-around");
    const places = await Promise.all(
      [cover.locator(".."), around].map((element) => element.boundingBox()),
    );
    expect(places[0]).toEqual(places[1]);
    await caption(browser, "Dropzone.FullScreen", "Files are over the page: it covers the box.");
    await drag(cover, ["drop"], [photo]);
    await reads(/^Added: photo\.png\./);
  });
});
