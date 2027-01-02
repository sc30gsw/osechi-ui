import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  type StatusIconButton,
  statusIconSectionId,
  type StatusIconToggle,
} from "#/src/sections/status-icon-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/StatusIconSection.tsx"));

const component = "StatusIcon";

const shapes = [
  "ring",
  "dashed ring",
  "turning arc",
  "filled arc",
  "disc",
  "check",
  "exclamation mark",
  "cross",
];

function drawnIn(root: HTMLElement | SVGElement, names: readonly string[]) {
  const all = [...(root.querySelector("svg")?.children ?? [])];
  const arc = all[names.indexOf("filled arc")];
  const disc = all[names.indexOf("disc")];
  if (arc === undefined || disc === undefined) throw new Error("the section draws no arc or disc");
  return {
    shown: names.filter((_, at) => {
      const shape = all[at];
      if (shape === undefined) return false;
      const { fillOpacity, strokeOpacity } = getComputedStyle(shape);
      return Number(shape === disc ? fillOpacity : strokeOpacity) > 0;
    }),
    filled: Number.parseFloat(getComputedStyle(arc).strokeDasharray),
    colour: getComputedStyle(disc).fill,
    width: Math.round(root.getBoundingClientRect().width * 100) / 100,
    role: root.getAttribute("role"),
    name: root.getAttribute("aria-label"),
    hidden: root.getAttribute("aria-hidden"),
  };
}

describe("StatusIcon in a freshly hydrated page", () => {
  test("the buttons after it hydrate, each status shows its own mark, and each prop changes it, checked off and then on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, statusIconSectionId, component);
    const section = inSection(playwrightPage(hydrated), statusIconSectionId);
    const icon = section.locator("[data-ref=StatusIcon]");
    const drawn = () => icon.evaluate(drawnIn, shapes);
    const atRest = () =>
      expect
        .poll(() => icon.evaluate((root) => root.getAnimations({ subtree: true }).length))
        .toBe(1);
    const button = (name: StatusIconButton | StatusIconToggle) =>
      section.getByRole("button", { name, exact: true });
    const still = (image: string, name?: StatusIconButton | StatusIconToggle) => ({
      image,
      parts: name === undefined ? [icon] : [icon, button(name)],
    });

    await caption(
      browser,
      component,
      "「Run」を押す前：細い輪は、待っている印です。",
      still("run"),
    );
    await expect.poll(drawn).toMatchObject({
      shown: ["ring"],
      role: "img",
      name: "Upload waiting",
    });
    await button("Run").click();
    await caption(
      browser,
      component,
      "「Run」を押した後：輪の一部が回り、実行中になります。",
      still("run", "Run"),
    );
    await expect.poll(drawn).toMatchObject({ shown: ["turning arc"], name: "Upload running" });

    await caption(
      browser,
      component,
      "「Finish」を押す前：輪の一部が回っています。",
      still("finish"),
    );
    await button("Finish").click();
    await expect.poll(drawn).toMatchObject({ shown: ["disc", "check"], name: "Upload done" });
    await atRest();
    await caption(
      browser,
      component,
      "「Finish」を押した後：輪が閉じて緑に塗られ、チェックが書かれました。",
      still("finish", "Finish"),
    );

    await caption(browser, component, "「Fail」を押す前：完了の印です。", still("fail"));
    await button("Fail").click();
    await expect.poll(drawn).toMatchObject({ shown: ["disc", "exclamation mark"] });
    await atRest();
    await caption(
      browser,
      component,
      "「Fail」を押した後：赤い失敗の印に変わり、感嘆符が書かれました。",
      still("fail", "Fail"),
    );

    await caption(browser, component, "「Cancel」を押す前：失敗の印です。", still("cancel"));
    await button("Cancel").click();
    await expect.poll(drawn).toMatchObject({ shown: ["dashed ring", "cross"] });
    await atRest();
    await caption(
      browser,
      component,
      "「Cancel」を押した後：灰色の点線の輪に変わり、バツが書かれました。",
      still("cancel", "Cancel"),
    );

    await button("Run").click();
    await caption(
      browser,
      component,
      "「At 60%」を押す前：進み具合がないので、回っています。",
      still("value"),
    );
    await expect.poll(drawn).toMatchObject({ shown: ["turning arc"], role: "img" });
    await button("At 60%").click();
    await expect.poll(drawn).toMatchObject({
      shown: ["ring", "filled arc"],
      filled: 60,
      role: "progressbar",
    });
    await caption(
      browser,
      component,
      "「At 60%」を押した後：回るのをやめ、輪が 60% まで埋まりました。",
      still("value", "At 60%"),
    );
    expect(await icon.getAttribute("aria-valuetext")).toBe("60%");

    await caption(
      browser,
      component,
      "「Finish」を押す前：輪が 60% まで埋まっています。",
      still("finish-from-value"),
    );
    await button("Finish").click();
    await expect.poll(drawn).toMatchObject({ shown: ["disc", "check"], role: "img" });
    await atRest();
    await caption(
      browser,
      component,
      "「Finish」を押した後：残りが埋まり、チェックが書かれました。",
      still("finish-from-value", "Finish"),
    );

    await caption(browser, component, "「Large」を押す前：幅は 40 ピクセルです。", still("large"));
    await expect.poll(drawn).toMatchObject({ width: 40 });
    await button("Large").click();
    await expect.poll(drawn).toMatchObject({ width: 64 });
    await caption(
      browser,
      component,
      "「Large」を押した後：幅が 64 ピクセルになりました。",
      still("large", "Large"),
    );

    const { colour } = await drawn();
    await caption(
      browser,
      component,
      "「Own colour」を押す前：完了の印は緑です。",
      still("colour"),
    );
    await button("Own colour").click();
    await atRest();
    await caption(
      browser,
      component,
      "「Own colour」を押した後：印が、指定した紫になりました。",
      still("colour", "Own colour"),
    );
    expect((await drawn()).colour).not.toBe(colour);

    await caption(
      browser,
      component,
      "「Text tells it」を押す前：画面の読み上げソフトは、印の名前を読みます。",
      still("name"),
    );
    expect(await drawn()).toMatchObject({ role: "img", name: "Upload done", hidden: null });
    await button("Text tells it").click();
    await expect.poll(drawn).toMatchObject({ role: null, name: null, hidden: "true" });
    await caption(
      browser,
      component,
      "「Text tells it」を押した後：見た目は同じですが、印は読まれず、隣の文だけが読まれます。",
      still("name", "Text tells it"),
    );
  });
});
