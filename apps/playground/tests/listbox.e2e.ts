import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf } from "#/tests/support/size-of.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Listbox";
const test = base.extend(showsOnly("../src/sections/ListboxSection.tsx"));

describe("the ferries and the stops of a day out", () => {
  test("chooses by press and by key, keeps what a search hides, and follows its settings", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "listbox", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "listbox");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const list = (name: string) => section.getByRole("listbox", { name, exact: true });
    const ferry = (name: string) => list("Ferry").getByRole("option", { name, exact: true });
    const stop = (name: string) => list("Stops").getByRole("option", { name, exact: true });
    const taken = section.getByLabel("Ferry taken", { exact: true });
    const visited = section.getByLabel("Stops visited", { exact: true });
    const search = section.getByRole("searchbox", { name: "Find a stop", exact: true });
    const reads = (place: typeof taken, text: string) =>
      expect.poll(() => place.textContent()).toBe(text);

    const pressed = { image: "press", parts: [list("Ferry"), taken] };
    await caption(browser, component, "押す前：Noon ferry が選ばれている。", pressed);
    await ferry("Evening ferry").click();
    await reads(taken, "evening");
    await caption(browser, component, "押した後：Evening ferry に選択が移った。", pressed);

    const cleared = { image: "deselect", parts: [list("Ferry"), taken] };
    await caption(browser, component, "もう一度押す前：Evening ferry が選ばれている。", cleared);
    await ferry("Evening ferry").click();
    await reads(taken, "no ferry");
    await caption(browser, component, "もう一度押した後：何も選ばれていない。", cleared);

    const keyed = { image: "keyboard", parts: [list("Ferry"), taken] };
    await caption(browser, component, "キーを押す前：何も選ばれていない。", keyed);
    await ferry("Evening ferry").focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await reads(taken, "noon");
    await caption(browser, component, "Home、下矢印、Enter の後：Noon ferry を選んだ。", keyed);

    const several = { image: "multiple", parts: [list("Stops"), visited] };
    await caption(browser, component, "押す前：選ばれているのは Uno だけ。", several);
    await stop("Naoshima").click();
    await reads(visited, "Uno, Naoshima");
    await caption(browser, component, "押した後：Uno を残したまま、Naoshima も選んだ。", several);

    const sought = { image: "search", parts: [search, list("Stops"), visited] };
    await caption(browser, component, "文字を入れる前：すべての行き先が見える。", sought);
    await search.fill("taka");
    await expect.poll(() => list("Stops").getByRole("option").count()).toBe(1);
    await stop("Takamatsu").click();
    await reads(visited, "Uno, Naoshima, Takamatsu");
    await caption(
      browser,
      component,
      "taka で探して選んだ後：隠れた 2 つの選択も、消えずに残る。",
      sought,
    );

    const nothing = { image: "nothing-found", parts: [search, list("Stops").locator("..")] };
    await caption(browser, component, "文字を変える前：Takamatsu が見つかっている。", nothing);
    await search.fill("zzz");
    await expect
      .poll(() => section.getByText("No stop has this name", { exact: true }).count())
      .toBe(1);
    await caption(browser, component, "合うものがない文字の後：知らせの文が出た。", nothing);
    await search.fill("");

    const limited = { image: "limit", parts: [list("Stops"), button("Two stops at most")] };
    await stop("Takamatsu").click();
    await caption(browser, component, "上限を付ける前：残りの行き先も選べる。", limited);
    await button("Two stops at most").click();
    await expect.poll(() => stop("Teshima").getAttribute("aria-disabled")).toBe("true");
    await caption(browser, component, "上限を 2 つにした後：残りは薄くなり、選べない。", limited);
    await button("Two stops at most").click();

    const short = { image: "max-height", parts: [list("Stops"), button("A short list")] };
    await caption(browser, component, "押す前：一覧はすべての行を見せる。", short);
    await button("A short list").click();
    await expect.poll(async () => (await sizeOf(list("Stops"))).height).toBe(160);
    await caption(browser, component, "押した後：高さ 160px に収まり、中で動かせる。", short);
    await button("A short list").click();

    const lettered = {
      image: "filter",
      parts: [search, list("Stops"), button("Find by the first letters")],
    };
    await search.fill("no");
    await caption(browser, component, "押す前：no を途中に含む Uno も見つかる。", lettered);
    await button("Find by the first letters").click();
    await search.fill("na");
    await expect.poll(() => list("Stops").getByRole("option").count()).toBe(1);
    await caption(browser, component, "押した後：na で始まる Naoshima だけが見つかる。", lettered);
    await search.fill("");

    const settings = [
      ["Tick on the right", "check-icon-position", "印は名前の左にある", "印が右の端に移った"],
      [
        "Leave no room for a tick",
        "aligned-labels",
        "どの行の名前も、左の端がそろっている",
        "印のない行の名前が、左へ寄った",
      ],
      ["Hide the tick", "without-a-tick", "選んだ行に印がある", "印が消えた"],
      ["Large options", "size", "文字と行は標準の大きさ", "文字と行が大きくなった"],
      ["Say what is wrong", "error", "一覧の下に何も出ていない", "一覧の下に、誤りの文が赤く出た"],
      [
        "Turn the ferries off",
        "disabled",
        "行ははっきり見える",
        "すべての行が薄くなり、選べなくなった",
      ],
    ] as const;
    for (const [name, image, before, after] of settings) {
      const shown = { image, parts: [list("Ferry"), button(name)] };
      await caption(browser, component, `押す前：${before}。`, shown);
      await button(name).click();
      await expect.poll(() => button(name).getAttribute("aria-pressed")).toBe("true");
      await caption(browser, component, `押した後：${after}。`, shown);
      await button(name).click();
    }

    const kept = {
      image: "allow-deselect",
      parts: [list("Ferry"), button("Keep one chosen"), taken],
    };
    await button("Keep one chosen").click();
    await caption(browser, component, "選ばれた行を押す前：Noon ferry が選ばれている。", kept);
    await ferry("Noon ferry").click();
    await reads(taken, "noon");
    await caption(browser, component, "選ばれた行を押した後：選択は外れない。", kept);
    await button("Keep one chosen").click();

    const still = {
      image: "read-only",
      parts: [list("Ferry"), button("Only show the ferry"), taken],
    };
    await button("Only show the ferry").click();
    await caption(browser, component, "ほかの行を押す前：Noon ferry が選ばれている。", still);
    await ferry("Morning ferry").click();
    await reads(taken, "noon");
    await caption(
      browser,
      component,
      "ほかの行を押した後：見るだけの一覧なので、変わらない。",
      still,
    );

    await expect.poll(() => section.locator("#guides-sent").inputValue()).toBe("Ume Sato");
  });
});
