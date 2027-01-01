import { Buffer } from "node:buffer";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { FileChooser } from "playwright";
import { fileInputSectionId, fileNames } from "#/src/sections/file-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/FileInputSection.tsx"));

const component = "FileInput";

const file = (name: string) => ({ name, mimeType: "image/png", buffer: Buffer.from(name) });

type Hydrated = Parameters<typeof playwrightPage>[0];

function drive(hydrated: Hydrated) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, fileInputSectionId);
  const dialogs: FileChooser[] = [];
  page.on("filechooser", (dialog) => dialogs.push(dialog));
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  const field = (label: string) => section.getByRole("button", { name: new RegExp(`^${label}`) });
  return {
    section,
    button,
    field,
    dialogs,
    pick: async (name: string, files: readonly string[]) => {
      await field(name).click();
      await expect.poll(() => dialogs.length).toBe(1);
      await dialogs.splice(0)[0]?.setFiles(files.map(file));
    },
  };
}

describe("the file inputs of the playground", () => {
  test("a press on the field opens the dialog, the file picked shows and is sent, and the clear button takes it away", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, fileInputSectionId, component);
    const { section, button, field, pick } = drive(hydrated);
    const shown = () => field(fileNames.receipt).textContent();
    const sent = () => section.getByRole("status").textContent();
    const remove = button(fileNames.removeReceipt);

    const picked = { image: "pick-and-clear", parts: [field(fileNames.receipt), remove] };
    await caption(browser, component, "選ぶ前：ファイルも消すボタンもない。", picked);
    expect(await shown()).toBe(fileNames.none);
    expect(await remove.count()).toBe(0);
    await pick(fileNames.receipt, ["receipt.png"]);
    await expect.poll(shown).toBe("receipt.png");
    await button(fileNames.send).click();
    await expect.poll(sent).toBe("receipt.png");
    await caption(browser, component, "選んだ後：名前が見え、フォームが送る。", picked);

    await button(fileNames.reset).click();
    await button(fileNames.send).click();
    await expect.poll(sent).toBe("receipt.png");
    await caption(browser, component, "フォームをリセットした後：ファイルは残る。", picked);

    await remove.click();
    await expect.poll(shown).toBe(fileNames.none);
    expect(await remove.count()).toBe(0);
    await button(fileNames.send).click();
    await expect.poll(sent).toBe("No receipt");
    await caption(browser, component, "消すボタンの後：何も見えず、何も送らない。", picked);
    await pick(fileNames.receipt, ["receipt.png"]);
    await expect.poll(shown).toBe("receipt.png");
    await caption(browser, component, "同じファイルを選んだ後：また見える。", picked);
  });

  test("the app holds several photos, refuses too many, and can lock or close the field", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, fileInputSectionId, component);
    const { section, button, field, dialogs, pick } = drive(hydrated);
    const shown = () => field(fileNames.photos).textContent();
    const clear = button("Clear");
    const count = (text: string) => section.getByText(text, { exact: true }).count();

    const several = { image: "pick-several", parts: [field(fileNames.photos), clear] };
    await caption(browser, component, "選ぶ前：写真はない。", several);
    await pick(fileNames.photos, ["top.png", "side.png"]);
    await expect.poll(shown).toBe("top.pngside.png");
    expect([await count("2/3"), await clear.count()]).toEqual([1, 1]);
    await caption(browser, component, "2 枚選んだ後：名前、消すボタン、枚数が見える。", several);
    await pick(fileNames.photos, ["a.png", "b.png", "c.png", "d.png"]);
    await expect.poll(shown).toBe("top.pngside.png");
    await caption(browser, component, "4 枚選んだ後：アプリが断り、2 枚のまま。", several);

    const sections = {
      image: "clear-button-only",
      parts: [field(fileNames.photos), clear, section.getByText("2/3", { exact: true })],
    };
    await caption(browser, component, "切り替える前：枚数と消すボタンが並ぶ。", sections);
    await button("Clear button only").click();
    await expect.poll(() => count("2/3")).toBe(0);
    await caption(
      browser,
      component,
      "clearSectionMode を clear にした後：消すボタンだけ残る。",
      sections,
    );
    await button("Clear button only").click();

    const locked = { image: "read-only", parts: [field(fileNames.photos), clear] };
    await caption(browser, component, "readOnly にする前：消すボタンがある。", locked);
    await button("Photos sent").click();
    await expect.poll(() => clear.count()).toBe(0);
    await field(fileNames.photos).click();
    expect([dialogs.length, await field(fileNames.photos).isEnabled()]).toEqual([0, true]);
    await caption(
      browser,
      component,
      "readOnly にした後：消すボタンがなく、押しても開かない。",
      locked,
    );
    await button("Photos sent").click();

    const closed = { image: "disabled", parts: [field(fileNames.photos)] };
    await caption(browser, component, "無効にする前：欄を押せる。", closed);
    await button("Photos closed").click();
    await expect.poll(() => field(fileNames.photos).isDisabled()).toBe(true);
    await caption(browser, component, "無効にした後：欄を押せない。", closed);
    await button("Photos closed").click();
    await expect.poll(() => field(fileNames.photos).isDisabled()).toBe(false);
    await caption(browser, component, "無効を解いた後：また押せる。", closed);
  });
});
