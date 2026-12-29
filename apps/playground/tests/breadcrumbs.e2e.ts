import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/BreadcrumbsSection.tsx"));

const component = "Breadcrumbs";

describe("Breadcrumbs in a freshly hydrated page", () => {
  test("a folder opened joins the path behind a separator, a link goes back to its folder, and each setting changes the separators", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "breadcrumbs", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "breadcrumbs");
    const path = section.getByRole("navigation", { name: "Path", exact: true });
    const separators = path.locator(".osechi-Breadcrumbs-separator");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const drawn = () =>
      path.evaluate((root) =>
        [...root.children].map((part) => (part.ariaHidden === "true" ? ">" : part.textContent)),
      );
    const eachSeparator = () =>
      separators.evaluateAll((all) =>
        all.map((separator) => {
          const { marginInlineEnd, marginInlineStart } = getComputedStyle(separator);
          const icon = separator.querySelector("svg");
          return {
            text: separator.textContent,
            icon: Math.round((icon?.getBoundingClientRect().width ?? 0) * 100) / 100,
            margins: [marginInlineStart, marginInlineEnd],
          };
        }),
      );

    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const still = (image: string, name?: string) => ({
      image,
      parts: name === undefined ? [path] : [path, button(name)],
    });

    const next = "Open the next folder";
    await caption(
      browser,
      component,
      "押す前：道のりは Home と、今のページの Library。",
      still("open-the-next-folder", next),
    );
    expect(await drawn()).toEqual(["Home", ">", "Library"]);
    expect(await path.locator("[aria-current]").textContent()).toBe("Library");

    await press(next);
    await caption(
      browser,
      component,
      "押した後：Library がリンクになり、区切りの後ろに Data が並んだ。",
      still("open-the-next-folder", next),
    );
    expect(await drawn()).toEqual(["Home", ">", "Library", ">", "Data"]);
    expect(await path.locator("[aria-current]").textContent()).toBe("Data");

    await caption(
      browser,
      component,
      "Home を押す前：Home の後ろに Library と Data が並んでいる。",
      still("go-back"),
    );
    await path.getByRole("link", { name: "Home", exact: true }).click();
    await caption(
      browser,
      component,
      "Home を押した後：Home だけが残り、区切りも消えた。",
      still("go-back"),
    );
    expect(await drawn()).toEqual(["Home"]);
    await press(next);
    await press(next);

    const chevron = { text: "", icon: 12, margins: ["4px", "6px"] };
    const switches = [
      {
        name: "Arrows",
        image: "arrows",
        off: "区切りは山形。",
        on: "区切りが矢印に変わった。",
        separator: { text: "→", icon: 0, margins: ["4px", "6px"] },
      },
      {
        name: "Dots",
        image: "dots",
        off: "区切りは山形。",
        on: "区切りが、アプリの描いた点に変わった。",
        separator: { text: "", icon: 4, margins: ["4px", "6px"] },
      },
      {
        name: "Wide margins",
        image: "wide-margins",
        off: "区切りの余白は、前が 4px、後ろが 6px。",
        on: "区切りの余白が、前も後ろも 16px に広がった。",
        separator: { ...chevron, margins: ["16px", "16px"] },
      },
    ];
    for (const { name, image, off, on, separator } of switches) {
      await caption(browser, component, `${name} を入れる前：${off}`, still(image, name));
      expect(await eachSeparator()).toEqual([chevron, chevron]);
      await press(name);
      await caption(browser, component, `${name} を入れた後：${on}`, still(image, name));
      expect(await eachSeparator()).toEqual([separator, separator]);
      await press(name);
      expect(await eachSeparator()).toEqual([chevron, chevron]);
    }
  });
});
