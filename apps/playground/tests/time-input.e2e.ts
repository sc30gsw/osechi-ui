import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  timeInputNames,
  timeInputSectionId,
  type timeInputToggles,
} from "#/src/sections/time-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/TimeInputSection.tsx"));

const component = "TimeInput";

describe("the time inputs of the playground", () => {
  test("a typed time reaches the app, a time outside the limits turns into the limit when the input is left, and each setting changes the input", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timeInputSectionId, component);
    const section = inSection(playwrightPage(hydrated), timeInputSectionId);
    const live = section.getByLabel(timeInputNames.live, { exact: true });
    const field = section.locator(".osechi-TimeInput-root").first();
    const heard = section.getByRole("status");
    const press = (name: (typeof timeInputToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const styleOf = (property: string) =>
      live.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const leave = () => section.getByRole("heading", { name: component, exact: true }).click();
    const leaveWith = async (time: string) => {
      await live.fill(time);
      await leave();
    };

    await caption(browser, component, "Type a time: before. It is 12:00.");
    expect(await live.inputValue()).toBe("12:00");
    await leaveWith("07:30");
    await expect.poll(() => heard.textContent()).toBe("07:30");
    expect(await live.inputValue()).toBe("07:30");
    await caption(browser, component, "Type a time: after. The app heard 07:30, and it stays.");

    await caption(browser, component, "Earliest: before (off). 07:30 is allowed.");
    await press("Hold it to 10:00 or later");
    await expect.poll(() => live.getAttribute("min")).toBe("10:00");
    await leaveWith("07:45");
    await expect.poll(() => live.inputValue()).toBe("10:00");
    await expect.poll(() => heard.textContent()).toBe("10:00");
    await caption(browser, component, "Earliest: after (on). 07:45 turned into 10:00.");
    await press("Hold it to 10:00 or later");
    await leaveWith("07:45");
    expect(await live.inputValue()).toBe("07:45");

    await caption(browser, component, "Latest: before (off). 21:00 is allowed.");
    await leaveWith("21:00");
    expect(await live.inputValue()).toBe("21:00");
    await press("Hold it to 18:00 or earlier");
    await live.focus();
    await leave();
    await expect.poll(() => live.inputValue()).toBe("18:00");
    await caption(browser, component, "Latest: after (on). 21:00 turned into 18:00.");
    await press("Hold it to 18:00 or earlier");

    await caption(browser, component, "Seconds: before (off). There are hours and minutes.");
    expect(await live.getAttribute("step")).toBe("60");
    await press("Ask for the seconds");
    await expect.poll(() => live.getAttribute("step")).toBe("1");
    await leaveWith("18:00:45");
    await expect.poll(() => heard.textContent()).toBe("18:00:45");
    await caption(browser, component, "Seconds: after (on). The input takes 18:00:45.");
    await leaveWith("18:00:00");
    await press("Ask for the seconds");

    await caption(browser, component, "Disabled: before (off). The input is solid.");
    expect(await styleOf("opacity")).toBe("1");
    await press("Turn the input off");
    await expect.poll(() => live.isDisabled()).toBe(true);
    expect(await styleOf("opacity")).toBe("0.5");
    await caption(browser, component, "Disabled: after (on). The input is half as strong.");
    await press("Turn the input off");

    await caption(browser, component, "Error: before (off). There is no message.");
    await press("Show the error");
    await expect.poll(() => live.getAttribute("aria-invalid")).toBe("true");
    expect(await field.textContent()).toContain("We are closed then");
    await caption(browser, component, "Error: after (on). A thick line and a message show.");
    await press("Show the error");

    await caption(browser, component, "Filled: before (off). The input has the page's colour.");
    const page = await styleOf("background-color");
    await press("Fill the input");
    await expect.poll(() => styleOf("background-color")).not.toBe(page);
    await caption(browser, component, "Filled: after (on). The input has a surface of its own.");
    await press("Fill the input");

    await caption(browser, component, "Size: before (sm).");
    const small = Number.parseFloat(await styleOf("height"));
    await press("Enlarge the input");
    await expect
      .poll(async () => Number.parseFloat(await styleOf("height")))
      .toBeGreaterThan(small);
    await caption(browser, component, "Size: after (xl). The input is larger.");
  });

  test("a form reset brings the first time back, and the app's theme gives the size and the seconds", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timeInputSectionId, component);
    const section = inSection(playwrightPage(hydrated), timeInputSectionId);
    const visit = section.getByLabel(timeInputNames.form, { exact: true });
    const themed = section.getByLabel(timeInputNames.themed, { exact: true });

    await caption(browser, component, "Reset: before. The visit is at 09:15.");
    expect(await visit.inputValue()).toBe("09:15");
    await visit.fill("13:45");
    expect(await visit.inputValue()).toBe("13:45");
    await section.getByRole("button", { name: "Bring the first times back", exact: true }).click();
    await expect.poll(() => visit.inputValue()).toBe("09:15");
    await caption(browser, component, "Reset: after. 13:45 turned back into 09:15.");

    expect(await themed.getAttribute("step")).toBe("1");
    expect(await themed.inputValue()).toBe("09:15:30");
    await caption(
      browser,
      component,
      "The theme makes the last input larger and asks for seconds.",
    );
  });

  test("an input without a time is marked as empty until a time is typed", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timeInputSectionId, component);
    const section = inSection(playwrightPage(hydrated), timeInputSectionId);
    const closing = section.getByLabel(timeInputNames.empty, { exact: true });
    const isMarked = () => closing.evaluate((input) => input.hasAttribute("data-empty"));

    await caption(browser, component, "Empty: before. The input holds no time.");
    expect(await isMarked()).toBe(true);
    await closing.fill("22:45");
    await expect.poll(isMarked).toBe(false);
    await caption(browser, component, "Empty: after. It holds 22:45.");
    await closing.fill("");
    await expect.poll(isMarked).toBe(true);
  });
});
