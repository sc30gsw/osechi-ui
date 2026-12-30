import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { stepperNames } from "#/src/sections/stepper-setups.ts";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { textOf } from "#/tests/support/text-box.ts";

const test = base.extend(showsOnly("../src/sections/StepperSection.tsx"));

const component = "Stepper";
const { account, one, vertical, yellow } = stepperNames;
const sectionId = "stepper";

type Page = ReturnType<typeof playwrightPage>;

type Setting = {
  readonly name: string;
  readonly before: string;
  readonly after: string;
  readonly reads: () => Promise<unknown>;
  readonly from: unknown;
  readonly to: unknown;
};

function driveOf(page: Page) {
  const section = inSection(page, sectionId);
  const stepper = (name: string) => section.locator(`[data-testid="${name}"]`);
  const checkout = stepper("checkout");
  const step = (label: string, of = checkout) => of.getByRole("button").filter({ hasText: label });
  const iconOf = (label: string) => step(label).locator(".osechi-StepperStep-stepIcon");
  const heightOf = (label: string) =>
    iconOf(label).evaluate((icon) => getComputedStyle(icon).height);
  const placeOfTheIcon = (label: string) =>
    step(label).evaluate((button) => {
      const [icon, text] = ["stepIcon", "stepLabel"].map((part) =>
        button.querySelector(`.osechi-StepperStep-${part}`)?.getBoundingClientRect(),
      );
      if (icon === undefined || text === undefined) return "missing";
      if (icon.bottom <= text.top) return "above";
      return icon.left < text.left ? "left" : "right";
    });
  return {
    section,
    stepper,
    checkout,
    step,
    iconOf,
    heightOf,
    placeOfTheIcon,
    active: (of = checkout) => of.locator('[aria-current="step"]').textContent(),
    list: checkout.locator(".osechi-Stepper-steps"),
    content: checkout.locator(".osechi-Stepper-content"),
    heard: textOf(section.getByText(/^Account is/)),
    button: (name: string) => section.getByRole("button", { name, exact: true }),
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    says: (text: string) => section.getByText(text).waitFor(),
  };
}

describe("Stepper in a freshly hydrated page", () => {
  test("a press moves the step and its content, and each setting changes the stepper", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const {
      button,
      checkout,
      heard,
      step,
      iconOf,
      heightOf,
      placeOfTheIcon,
      active,
      list,
      content,
      press,
      says,
    } = driveOf(page);
    const card = checkout.getByRole("textbox", { name: "Card number", exact: true });
    const tell = async (text: string, image: string, ...parts: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts });
    };

    await tell("押す前：1 つ目の Account の中身が出ている。", "press-a-step", checkout, heard);
    expect(await active()).toBe("1AccountCreate it");
    expect(await content.textContent()).toBe("Choose a name and a password.");
    expect(await card.count()).toBe(0);

    await step("Payment").click();
    await tell("Payment を押した後：カードの入力欄に替わった。", "press-a-step", checkout, heard);
    await card.waitFor();
    await says("Account is done, 3 steps, heard step 2, card removed 0 times");
    await step("Review").focus();
    await tell("Enter を押す前：Review にフォーカスがある。", "enter-on-a-step", checkout, heard);
    await page.keyboard.press("Enter");
    await tell(
      "Enter を押した後：Review の中身に替わり、カードの入力欄は消えた。",
      "enter-on-a-step",
      checkout,
      heard,
    );
    await says("Account is done, 3 steps, heard step 3, card removed 1 times");
    expect(await card.count()).toBe(0);
    await step(account).focus();
    await tell("Space を押す前：Account にフォーカスがある。", "space-on-a-step", checkout, heard);
    await page.keyboard.press("Space");
    await tell("Space を押した後：1 つ目の Account に戻った。", "space-on-a-step", checkout, heard);
    await expect.poll(active).toBe("1AccountCreate it");

    await tell("Next を押す前：今の手順は Account。", "next", checkout, button("Next"));
    await press("Next");
    await tell("Next を押した後：今の手順が Payment になった。", "next", checkout, button("Next"));
    await expect.poll(active).toContain("Payment");
    await tell(
      "To the last を押す前：今の手順は Payment。",
      "to-the-last",
      checkout,
      button("To the last"),
    );
    await press("To the last");
    await tell(
      "To the last を押した後：今の手順が Review になった。",
      "to-the-last",
      checkout,
      button("To the last"),
    );
    await expect.poll(active).toContain("Review");
    await tell("Order を押す前：今の手順は Review。", "order", checkout, button("Order"));
    await press("Order");
    await tell(
      "Order を押した後：すべて終わり、最後の文が出た。",
      "order",
      checkout,
      button("Order"),
    );
    await expect.poll(() => content.textContent()).toBe("Your order is on its way.");
    await tell("Back を押す前：すべて終わっている。", "back", checkout, button("Back"));
    await press("Back");
    await tell("Back を押した後：Review に戻った。", "back", checkout, button("Back"));
    await expect.poll(active).toContain("Review");
    await tell(
      "Skip to the end を押す前：今の手順は Review。",
      "skip-to-the-end",
      checkout,
      button("Skip to the end"),
    );
    await press("Skip to the end");
    await tell(
      "Skip to the end を押した後：最後の文が出た。",
      "skip-to-the-end",
      checkout,
      button("Skip to the end"),
    );
    await expect.poll(() => content.textContent()).toBe("Your order is on its way.");
    await tell(
      "Start again を押す前：すべて終わっている。",
      "start-again",
      checkout,
      button("Start again"),
    );
    await press("Start again");
    await tell(
      "Start again を押した後：1 つ目の Account に戻った。",
      "start-again",
      checkout,
      button("Start again"),
    );
    await expect.poll(active).toContain(account);
    await tell(
      "To step 2 を押す前：今の手順は Account。",
      "to-step-2",
      checkout,
      button("To step 2"),
    );
    await press("To step 2");
    await tell(
      "To step 2 を押した後：今の手順が Payment になった。",
      "to-step-2",
      checkout,
      button("To step 2"),
    );
    await expect.poll(active).toContain("Payment");

    const settings: readonly Setting[] = [
      {
        name: vertical,
        before: "手順は横に並ぶ。",
        after: "手順が縦に並び、アイコンの下に線が付いた。",
        reads: () => list.evaluate((steps) => getComputedStyle(steps).flexDirection),
        from: "row",
        to: "column",
      },
      {
        name: "Label below",
        before: "名前はアイコンの横。",
        after: "名前がアイコンの下へ移った。",
        reads: () => placeOfTheIcon("Payment"),
        from: "left",
        to: "above",
      },
      {
        name: "Icon on the right",
        before: "アイコンは名前の左。",
        after: "アイコンが名前の右へ移った。",
        reads: () => placeOfTheIcon("Payment"),
        from: "left",
        to: "right",
      },
      {
        name: "Large",
        before: "アイコンの高さは 36px。",
        after: "アイコンの高さが 48px になった。",
        reads: () => heightOf("Payment"),
        from: "36px",
        to: "48px",
      },
      {
        name: "Square",
        before: "アイコンは丸い。",
        after: "アイコンの角が四角になった。",
        reads: () =>
          iconOf("Payment").evaluate((icon) => getComputedStyle(icon).borderTopLeftRadius),
        from: "9999px",
        to: "0px",
      },
      {
        name: "Big icons",
        before: "アイコンの高さは 36px。",
        after: "アイコンの高さが 56px になった。",
        reads: () => heightOf("Payment"),
        from: "36px",
        to: "56px",
      },
      {
        name: "Wide padding",
        before: "中身の上の余白は 16px。",
        after: "中身の上の余白が 60px に広がった。",
        reads: () => content.evaluate((shown) => getComputedStyle(shown).paddingTop),
        from: "16px",
        to: "60px",
      },
      {
        name: "Own icons",
        before: "チェックと番号が出る。",
        after: "済み、今、次の印が、アプリのものに変わった。",
        reads: async () =>
          (await checkout.locator(".osechi-StepperStep-stepIcon").allTextContents()).join(" "),
        from: " 2 3",
        to: "● ◐ ○",
      },
      {
        name: "One line",
        before: "入らない手順は、次の行へ折り返す。",
        after: "手順が 1 行のままになる。この幅では見た目は同じ。",
        reads: () => list.evaluate((steps) => getComputedStyle(steps).flexWrap),
        from: "wrap",
        to: "nowrap",
      },
      {
        name: "Previous only",
        before: "Review は押せる。",
        after: "まだ先の Review が、押せなくなった。",
        reads: () => step("Review").getAttribute("tabindex"),
        from: "0",
        to: "-1",
      },
      {
        name: "Keep content",
        before: "ページにある中身は、今の手順の 1 つだけ。",
        after: "全部の中身がページに残り、見えるのは 1 つ。見た目は同じ。",
        reads: async () => {
          const shown = await content.evaluateAll((all) =>
            all.map((each) => each.checkVisibility()),
          );
          return [shown.length, shown.filter(Boolean).length];
        },
        from: [1, 1],
        to: [4, 1],
      },
      {
        name: "Extra step",
        before: "手順は 3 つ。",
        after: "2 番目に Gift が増え、今の手順になった。",
        reads: async () => [await checkout.locator("[data-allow-click]").count(), await active()],
        from: [3, "2PaymentPay by card"],
        to: [4, "2GiftWrap it"],
      },
      {
        name: "Right to left",
        before: "Account は左端。",
        after: "Account が右端へ移った。",
        reads: async () => {
          const [first, last] = [
            await step(account).boundingBox(),
            await step("Review").boundingBox(),
          ];
          return (first?.x ?? 0) < (last?.x ?? 0);
        },
        from: true,
        to: false,
      },
    ];
    for (const { name, before, after, reads, from, to } of settings) {
      const image = name.toLowerCase().replaceAll(" ", "-");
      await tell(`${name} を入れる前：${before}`, image, checkout, button(name));
      await expect.poll(reads).toEqual(from);
      await press(name);
      await tell(`${name} を入れた後：${after}`, image, checkout, button(name));
      await expect.poll(reads).toEqual(to);
      await press(name);
    }

    const colours = () =>
      iconOf(account).evaluate((icon) => {
        const { backgroundColor, color } = getComputedStyle(icon);
        return { backgroundColor, color };
      });
    await tell(
      "Yellow を入れる前：終わった手順は青い。",
      "yellow",
      iconOf(account),
      button(yellow),
    );
    const blue = await colours();
    await press(yellow);
    await tell(
      "Yellow を入れた後：黄色になり、チェックは黒い。",
      "yellow",
      iconOf(account),
      button(yellow),
    );
    await expect.poll(async () => (await colours()).color).not.toBe(blue.color);
    const onYellow = await colours();
    expect(onYellow.backgroundColor).not.toBe(blue.backgroundColor);
    await tell(
      "White tick を入れる前：黄色の上のチェックは黒い。",
      "white-tick",
      iconOf(account),
      button("White tick"),
    );
    await press("White tick");
    await tell(
      "White tick を入れた後：黄色の上のチェックが白になった。",
      "white-tick",
      iconOf(account),
      button("White tick"),
    );
    await expect.poll(async () => (await colours()).color).toBe("rgb(255, 255, 255)");
  });

  test("each setting of one step changes that step alone", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const { button, checkout, step, iconOf, heightOf, placeOfTheIcon, active, press } =
      driveOf(page);
    const tell = async (text: string, image: string, ...parts: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts });
    };
    const both = async (reads: (label: string) => Promise<unknown>) => [
      await reads("Payment"),
      await reads("Review"),
    ];
    const signOf = (label: string) => iconOf(label).textContent();
    const partsOf = (label: string, part: string) =>
      step(label).locator(`.osechi-StepperStep-${part}`).count();

    await press("To step 2");
    await expect.poll(active).toContain("Payment");
    const settings: readonly Setting[] = [
      {
        name: "Busy",
        before: "Payment は番号を出す。",
        after: "Payment に、読み込み中の印が出た。",
        reads: () => both((label) => partsOf(label, "stepLoader")),
        from: [0, 0],
        to: [1, 0],
      },
      {
        name: "Own number",
        before: "Payment の番号は 2。",
        after: "番号が 9 になり、今の手順ではなくなった。",
        reads: () => both(signOf),
        from: ["2", "3"],
        to: ["9", "3"],
      },
      {
        name: "Own size",
        before: "どのアイコンも高さは 36px。",
        after: "Payment のアイコンだけ 28px になった。",
        reads: () => both(heightOf),
        from: ["36px", "36px"],
        to: ["28px", "36px"],
      },
      {
        name: "Own side",
        before: "どのアイコンも名前の左。",
        after: "Payment のアイコンだけ、名前の右へ移った。",
        reads: () => both(placeOfTheIcon),
        from: ["left", "left"],
        to: ["right", "left"],
      },
      {
        name: "No icon",
        before: "どの手順にもアイコンがある。",
        after: "Payment のアイコンが消え、文字だけになった。",
        reads: () => both((label) => partsOf(label, "stepIcon")),
        from: [1, 1],
        to: [0, 1],
      },
      {
        name: "Own step icons",
        before: "Payment は番号を出す。",
        after: "Payment に、アプリの「今」の印が出た。",
        reads: () => both(signOf),
        from: ["2", "3"],
        to: ["◧", "3"],
      },
      {
        name: "Marked done",
        before: "Payment は番号を出す。",
        after: "今の手順のままで、Payment にチェックが出た。",
        reads: () => both(signOf),
        from: ["2", "3"],
        to: ["", "3"],
      },
      {
        name: "Closed",
        before: "Payment は押せる。",
        after: "Payment が押せなくなった。",
        reads: () => both((label) => step(label).getAttribute("tabindex")),
        from: ["0", "0"],
        to: ["-1", "0"],
      },
    ];
    const drive = async ({ name, before, after, reads, from, to }: Setting) => {
      const image = name.toLowerCase().replaceAll(" ", "-");
      await tell(`${name} を入れる前：${before}`, image, checkout, button(name));
      await expect.poll(reads).toEqual(from);
      await press(name);
      await tell(`${name} を入れた後：${after}`, image, checkout, button(name));
      await expect.poll(reads).toEqual(to);
      await press(name);
    };
    for (const setting of settings) await drive(setting);

    const edgeOf = (label: string) =>
      iconOf(label).evaluate((icon) => getComputedStyle(icon).borderTopColor);
    await tell(
      "Own colour を入れる前：Payment の縁は青い。",
      "own-colour",
      iconOf("Payment"),
      button("Own colour"),
    );
    const blue = await edgeOf("Payment");
    await press("Own colour");
    await tell(
      "Own colour を入れた後：Payment の縁だけが赤になった。",
      "own-colour",
      iconOf("Payment"),
      button("Own colour"),
    );
    await expect.poll(() => edgeOf("Payment")).not.toBe(blue);
    await press("Own colour");

    await press(vertical);
    await drive({
      name: "Own line",
      before: "Account と Payment の下に、次の手順へ続く線がある。",
      after: "Payment の下の線だけが消えた。",
      reads: async () => [
        await partsOf(account, "verticalSeparator"),
        await partsOf("Payment", "verticalSeparator"),
      ],
      from: [1, 1],
      to: [1, 0],
    });
    await press(vertical);

    await press("Own step icons");
    await press("Marked done");
    await tell(
      "Own step icons と Marked done を入れた後：Payment に、アプリの「済み」の印が出た。",
      "step-icons-by-state",
      checkout,
    );
    await expect.poll(() => signOf("Payment")).toBe("■");
    await press("Marked done");
    await press("Start again");
    await tell(
      "Marked done を切って Start again を押した後：Payment に、アプリの「次」の印が出た。",
      "step-icons-by-state",
      checkout,
    );
    await expect.poll(() => signOf("Payment")).toBe("□");
    await press("Own step icons");

    await press("Previous only");
    await drive({
      name: "Always open",
      before: "Previous only が入っていて、先の手順は押せない。",
      after: "Payment だけが押せるようになった。",
      reads: () => both((label) => step(label).getAttribute("tabindex")),
      from: ["-1", "-1"],
      to: ["0", "-1"],
    });
  });

  test("an app that refuses keeps its step, and a stepper with no handler takes no press", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const { section, stepper, step, active, press, says } = driveOf(page);
    const tell = async (text: string, image: string, ...parts: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts });
    };
    const parcel = stepper("parcel");
    const asked = textOf(section.getByText(/^Asked for/));

    await tell("押す前：今の手順は Sent。", "app-takes", parcel);
    expect(await active(parcel)).toBe("2Sent");
    await step("Delivered", parcel).click();
    await tell("Delivered を押した後：アプリが受け入れ、手順が動いた。", "app-takes", parcel);
    await expect.poll(() => active(parcel)).toBe("3Delivered");
    await press("Refuse");
    await tell(
      "Refuse を入れて Packed を押す前：今の手順は Delivered。",
      "app-refuses",
      parcel,
      asked,
    );
    await step("Packed", parcel).click();
    await tell(
      "Packed を押した後：アプリに step 1 と届いたが、手順は Delivered のまま。",
      "app-refuses",
      parcel,
      asked,
    );
    await says("Asked for step 1");
    expect(await active(parcel)).toBe("3Delivered");

    const shown = stepper("shown");
    await tell(
      "Shown を押す前：active だけを渡した Stepper は、2 つ目にいる。",
      "no-handler",
      shown,
    );
    expect(await step("Shown", shown).getAttribute("tabindex")).toBe("-1");
    await step("Shown", shown).click();
    await tell("Shown を押した後：手順は動かない。", "no-handler", shown);
    expect(await active(shown)).toBe("2Only");

    const own = stepper("own");
    await tell("One を押す前：defaultActive で、2 つ目から始まる。", "default-active", own);
    expect(await active(own)).toBe("2Two");
    await step(one, own).click();
    await tell("One を押した後：アプリが何もしなくても、1 つ目へ動いた。", "default-active", own);
    await own.getByText("The first page.", { exact: true }).waitFor();
  });

  test("on a phone the steps stay in the page and take a finger, across, down and with labels below", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const { step, active, press, checkout } = driveOf(page);
    const size = { width: 360, height: 740 };
    const session =
      browser.name === "chromium" ? await page.context().newCDPSession(page) : undefined;
    if (session === undefined) {
      await page.setViewportSize(size);
    } else {
      await session.send("Emulation.setDeviceMetricsOverride", {
        ...size,
        deviceScaleFactor: 2,
        mobile: true,
      });
      await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    }
    const tap = async (label: string) => {
      const button = step(label);
      if (session === undefined) return button.click();
      await button.scrollIntoViewIfNeeded();
      const box = await button.boundingBox();
      if (box === null) throw new Error(`${label} is not drawn.`);
      const touchPoints = [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }];
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    const outside = () =>
      checkout.evaluate((stepper) =>
        [stepper, ...stepper.querySelectorAll("*")]
          .filter((each) => {
            const { left, right } = each.getBoundingClientRect();
            return left < 0 || right > document.documentElement.clientWidth;
          })
          .map((each) => each.classList.value),
      );

    for (const [name, image, setting] of [
      ["横に並べる", "phone-across", undefined],
      ["縦に並べる", "phone-down", vertical],
      ["名前を下に置く", "phone-labels-below", "Label below"],
    ] as const) {
      if (setting !== undefined) await press(setting);
      const still = { image, parts: [checkout] };
      await settled(page);
      await caption(browser, component, `${name}：触る前：手順は画面からはみ出さない。`, still);
      expect(await outside(), name).toEqual([]);
      for (const label of ["Payment", "Review", account]) {
        await tap(label);
        await settled(page);
        await caption(
          browser,
          component,
          `${label} に触った後：${label} が今の手順になった。`,
          still,
        );
        await expect.poll(active).toContain(label);
      }
      if (setting !== undefined) await press(setting);
    }
  });
});
