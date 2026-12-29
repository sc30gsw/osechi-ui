import type { Locator } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dropzoneSettingsId } from "#/src/sections/dropzone-settings-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { drag, type GivenFile } from "#/tests/support/dragging.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(
  showsOnly("../src/sections/DropzoneSection.tsx", "../src/sections/DropzoneSettingsSection.tsx"),
);

const photo: GivenFile = { name: "photo.png", type: "image/png" };
const other: GivenFile = { name: "other.png", type: "image/png" };
const report: GivenFile = { name: "report.pdf", type: "application/pdf" };

const over = ["dragenter", "dragover"];

const drawing = (colour: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="${colour}"/></svg>`;

const square = (name: string, colour: string) => ({
  name,
  mimeType: "image/svg+xml",
  buffer: Buffer.from(drawing(colour)),
});

const red: GivenFile = { name: "red.svg", type: "image/svg+xml", content: drawing("#b3261e") };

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

    await drag(zone, over, [photo]);
    await zone.getByText("Drop to see the pictures", { exact: true }).waitFor();
    await caption(browser, "Dropzone", "A picture is over it: teal, and a text that says yes.");
    await drag(zone, ["dragleave"], [photo]);
    await drag(zone, over, [report]);
    await zone.getByText("Only pictures can be shown", { exact: true }).waitFor();
    await caption(browser, "Dropzone", "A PDF file is over it: orange, and a text that says no.");
    await drag(zone, ["drop"], [report]);
    await expect.poll(message).toMatch(/^Added 0\. Refused: report\.pdf \(/);

    expect(await pictures.count()).toBe(2);

    await drag(zone, ["drop"], [red, report]);
    await expect.poll(message).toMatch(/^Added 1\. Refused: report\.pdf \(/);
    await expect.poll(() => pictures.count()).toBe(3);
    await caption(browser, "Dropzone", "Both at once: the picture is added, the PDF file refused.");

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
    let dialogs = 0;
    page.on("filechooser", () => {
      dialogs += 1;
    });
    const opensADialog = async (act: () => Promise<void>) => {
      const before = dialogs;
      await act();
      await expect.poll(() => dialogs).toBe(before + 1);
    };
    const opensNoDialog = async (act: () => Promise<void>) => {
      const before = dialogs;
      await act();
      await page.waitForTimeout(500);
      expect(dialogs).toBe(before);
    };

    await drop(photo, other);
    await reads(/^Added: photo\.png, other\.png\. Refused: none\. Drags the page heard: 1\./);
    await caption(browser, "Dropzone", "Two images are added.");

    await section
      .getByRole("combobox", { name: "Files to take", exact: true })
      .selectOption("PDF files");
    await drop(photo);
    await reads(/^Added: photo\.png, other\.png\. Refused: photo\.png \(/);
    await drop(report);
    await reads(/^Added: report\.pdf\. Refused: none\. Drags the page heard: 3\./);
    await caption(browser, "Dropzone", "PDF files: the image is refused, the PDF file is added.");
    await section
      .getByRole("combobox", { name: "Files to take", exact: true })
      .selectOption("Images");

    await toggle("Drags reach the page");
    await toggle("Several files at once");
    await drop(photo, other);
    await reads(/^Added: photo\.png\. Refused: .*\. Drags the page heard: 3\./);
    await caption(browser, "Dropzone", "One file at a time, and the page hears no drag.");

    await toggle("Renamed by the app");
    await drag(zone, over, [report]);
    await expect.poll(() => zone.getAttribute("data-reject")).not.toBeNull();
    await drag(zone, ["dragleave"], [report]);
    await drop(other);
    await reads(/^Added: my-other\.png\./);
    await zone.evaluate((element) => {
      const clipboardData = new DataTransfer();
      clipboardData.items.add(new File(["file"], "pasted.png", { type: "image/png" }));
      const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(paste, "clipboardData", { value: clipboardData });
      element.dispatchEvent(paste);
    });
    await reads(/^Added: my-pasted\.png\./);
    await caption(browser, "Dropzone", "Renamed by the app: the page gets the new name.");

    await toggle("Renamed by the app");

    await toggle("Refuses empty files");
    await zone
      .getByLabel("Files of one kind to add", { exact: true })
      .setInputFiles({ name: "empty.png", mimeType: "image/png", buffer: Buffer.alloc(0) });
    await reads(/^Added: my-pasted\.png\. Refused: empty\.png \(The file is empty\)\./);
    await caption(browser, "Dropzone", "Refuses empty files: a rule of the page gives the reason.");
    await toggle("Refuses empty files");

    const takesTheDrop = () => drag(section, ["drop"], [photo]);
    expect(await takesTheDrop()).toBe(true);
    await toggle("Keeps the page on a drop beside it");
    await expect.poll(takesTheDrop).toBe(false);
    await toggle("Keeps the page on a drop beside it");

    await toggle("Takes drags");
    await drag(zone, over, [photo]);
    expect(await zone.getAttribute("data-accept")).toBeNull();
    await toggle("Takes drags");

    const forget = zone.getByRole("button", { name: "Forget the files", exact: true });
    await opensADialog(() => forget.click({ force: true }));
    await toggle("Content takes presses");
    await opensNoDialog(() => forget.click());
    await reads(/^Added: none\./);
    await caption(browser, "Dropzone", "Content takes presses: the button inside works.");
    await toggle("Content takes presses");

    await opensADialog(() => zone.click());
    await toggle("Press opens the dialog");
    await opensNoDialog(() => zone.click());
    await toggle("Keys open the dialog");
    expect(await zone.getAttribute("tabindex")).toBeNull();
    await toggle("Keys open the dialog");
    await caption(browser, "Dropzone", "A press opens no dialog, but the Enter key does.");
    await opensADialog(async () => {
      await zone.focus();
      await page.keyboard.press("Enter");
    });

    await toggle("Comes with focus");
    await expect
      .poll(() => zone.evaluate((element) => element === document.activeElement))
      .toBe(true);
    await caption(browser, "Dropzone", "Comes with focus: the new dropzone has it.");

    await toggle("Loading dots");
    await zone.getByRole("status").getByText("Reading the pictures", { exact: true }).waitFor();
    await caption(
      browser,
      "Dropzone",
      "Loading dots cover it, and a reader hears Reading the pictures.",
    );
    await toggle("Loading dots");

    await toggle("Covers this box only");
    const cover = inSection(page, "kind-cover");
    await drag(section, over, [photo]);
    await expect.poll(() => cover.isVisible()).toBe(true);
    const around = section.getByTestId("dropzone-around");
    const placeOf = (element: Locator) =>
      element.evaluate((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return [x, y, width, height].map((side) => Math.round(side * 100) / 100);
      });
    expect(await placeOf(cover.locator(".."))).toEqual(await placeOf(around));
    await caption(browser, "Dropzone.FullScreen", "Files are over the page: it covers the box.");
    await drag(cover, ["drop"], [photo]);
    await reads(/^Added: photo\.png\. Refused: none\./);
    await drag(section, over, [report]);
    await expect.poll(() => cover.isVisible()).toBe(true);
    await drag(cover, ["drop"], [report]);
    await reads(/^Added: photo\.png\. Refused: report\.pdf \(/);
  });
});
