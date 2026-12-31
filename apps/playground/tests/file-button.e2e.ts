import { Buffer } from "node:buffer";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { FileChooser, Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const name = "FileButton";
const test = base.extend(showsOnly("../src/sections/FileButtonSection.tsx"));

const photo = (file: string) => ({
  name: file,
  mimeType: "image/png",
  buffer: Buffer.from(file),
});

function opened(page: Page): FileChooser[] {
  const dialogs: FileChooser[] = [];
  page.on("filechooser", (dialog) => dialogs.push(dialog));
  return dialogs;
}

describe("FileButton in a freshly hydrated page", () => {
  test("a click opens the browser's file dialog, the names of the photos picked show, the form sends them, and Remove the photo lets the same photo count again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "file-button", name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "file-button");
    const press = (label: string) =>
      section.getByRole("button", { name: label, exact: true }).click();
    const upload = section.getByRole("button", { name: "Upload a photo of your box", exact: true });
    const shown = () => section.getByRole("status").textContent();
    const dialogs = opened(page);
    const dialogOf = async () => {
      await upload.click();
      await expect.poll(() => dialogs.length).toBe(1);
      const [dialog] = dialogs.splice(0);
      if (dialog === undefined) throw new Error("The click opened no file dialog.");
      return dialog;
    };

    expect(await shown()).toBe("No photo yet");
    await caption(browser, name, "Before: no photo is picked.");
    const first = await dialogOf();
    expect(first.isMultiple()).toBe(false);
    await first.setFiles(photo("new-year.png"));
    await expect.poll(shown).toBe("new-year.png");
    await caption(browser, name, "After a click and a pick in the dialog: the photo's name shows.");

    await press("Send");
    await expect.poll(shown).toBe("Sent new-year.png");
    await caption(browser, name, "After Send: the form holds the photo under name.");

    await press("Remove the photo");
    await expect.poll(shown).toBe("No photo yet");
    await caption(browser, name, "After Remove the photo: no photo is picked.");
    await (await dialogOf()).setFiles(photo("new-year.png"));
    await expect.poll(shown).toBe("new-year.png");
    await caption(browser, name, "After a pick of the same photo: its name shows again.");

    await press("More than one photo");
    const several = await dialogOf();
    expect(several.isMultiple()).toBe(true);
    await several.setFiles([photo("top.png"), photo("bottom.png")]);
    await expect.poll(shown).toBe("top.png, bottom.png");
    await caption(browser, name, "multiple is on: two photos picked at once both show.");

    await press("Uploads closed");
    await expect.poll(() => upload.isDisabled()).toBe(true);
    await caption(browser, name, "disabled is on: the button takes no click.");
    await press("Uploads closed");
    await expect.poll(() => upload.isDisabled()).toBe(false);
    await caption(browser, name, "disabled is off: the button takes clicks again.");
  });
});
