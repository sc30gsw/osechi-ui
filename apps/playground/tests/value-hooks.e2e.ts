import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { hookExample } from "#/tests/support/hook-example.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ValueHooksSection.tsx"));

const sectionId = "value-hooks";

describe("the value and state hooks on a freshly hydrated page", () => {
  test("createCounter moves a count by its step, keeps it between its bounds and resets it", async ({
    hydrated,
  }) => {
    const hook = "createCounter";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field } = hookExample(hydrated, sectionId, hook);
    const count = (text: string) => reads("Count, from 0 to 10", text);

    await count("0");
    await caption(hydrated, hook, "Before: the count is 0.");
    await press("Decrement");
    await press("Increment");
    await count("1");
    await press("Set to 5");
    await field("Count in threes").check();
    await press("Increment");
    await count("8");
    await press("Increment");
    await count("10");
    await caption(hydrated, hook, "After 5 and two steps of three: the count stops at 10.");
    await press("Reset");
    await count("0");
    await caption(hydrated, hook, "After Reset: 0 again.");
  });

  test("createToggle goes round its options, takes one by name and is on or off without options", async ({
    hydrated,
  }) => {
    const hook = "createToggle";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads } = hookExample(hydrated, sectionId, hook);

    await reads("Size", "Small");
    await caption(hydrated, hook, "Before: Small, and not muted.");
    await press("Next size");
    await reads("Size", "Medium");
    await press("Choose Large");
    await reads("Size", "Large");
    await press("Next size");
    await reads("Size", "Small");
    await press("Mute");
    await reads("Muted", "true");
    await caption(hydrated, hook, "After Medium, Large and round to Small: Mute is on.");
    await press("Mute");
    await reads("Muted", "false");
  });

  test("createInputState takes the event of a text field and of a checkbox, a value and an updater", async ({
    hydrated,
  }) => {
    const hook = "createInputState";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field } = hookExample(hydrated, sectionId, hook);

    await caption(hydrated, hook, "Before: no name, and no news wanted.");
    await field("Name").fill("Ren");
    await reads("Name held", "Ren");
    await field("Send me the news").check();
    await reads("News wanted", "true");
    await press("Make it upper case");
    await reads("Name held", "REN");
    await press("Write Aya");
    await expect.poll(() => field("Name").inputValue()).toBe("Aya");
    await caption(hydrated, hook, "After typing, a tick and two buttons: the field holds Aya.");
  });

  test("createPrevious holds the text from before the last change", async ({ hydrated }) => {
    const hook = "createPrevious";
    await focusOn(hydrated, sectionId, hook);
    const { reads, field } = hookExample(hydrated, sectionId, hook);

    await reads("Before the last change", "no earlier text");
    await caption(hydrated, hook, "Before: nothing has changed yet.");
    await field("Type something").fill("tea");
    await field("Type something").fill("coffee");
    await reads("Now", "coffee");
    await reads("Before the last change", "tea");
    await caption(hydrated, hook, "After tea, then coffee: the previous text is tea.");
  });

  test("createValidatedState keeps the last valid address while a wrong one is typed", async ({
    hydrated,
  }) => {
    const hook = "createValidatedState";
    await focusOn(hydrated, sectionId, hook);
    const { reads, field } = hookExample(hydrated, sectionId, hook);
    const address = field("Your address");

    await reads("Valid", "true");
    await caption(hydrated, hook, "Before: the empty field starts as valid.");
    await address.fill("aya@example.com");
    await reads("Last valid address", "aya@example.com");
    await address.fill("aya@");
    await reads("Valid", "false");
    await reads("Last valid address", "aya@example.com");
    expect(await address.getAttribute("aria-invalid")).toBe("true");
    await caption(hydrated, hook, "After a wrong address: the last valid one is kept.");
  });

  test("createStateHistory goes back and forward, and drops what was ahead when a value is set", async ({
    hydrated,
  }) => {
    const hook = "createStateHistory";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, button } = hookExample(hydrated, sectionId, hook);

    await reads("History", "Winter");
    await caption(hydrated, hook, "Before: the history holds Winter alone.");
    for (const season of ["Spring", "Summer", "Autumn"]) await press(season);
    await press("Back two");
    await reads("Season", "Spring");
    await press("Forward");
    await reads("Season", "Summer");
    await reads("History", "Winter, Spring, Summer, Autumn");
    await caption(hydrated, hook, "After three seasons, two back and one forward: Summer.");
    await press("Back");
    await press("Autumn");
    await reads("History", "Winter, Spring, Autumn");
    expect(await button("Forward").isDisabled()).toBe(true);
    await caption(hydrated, hook, "After Back and Autumn: the seasons that were ahead are gone.");
    await press("Start over");
    await reads("History", "Winter");
  });

  test("createSetState changes the keys it is given and keeps the others", async ({ hydrated }) => {
    const hook = "createSetState";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads } = hookExample(hydrated, sectionId, hook);

    await reads("Person", '{"name":"Aya","age":35,"job":"Engineer"}');
    await caption(hydrated, hook, "Before: Aya, 35, Engineer.");
    await press("Change the name");
    await reads("Person", '{"name":"Ren","age":35,"job":"Engineer"}');
    await press("Change age and job");
    await press("One year older");
    await reads("Person", '{"name":"Ren","age":26,"job":"Chef"}');
    await caption(hydrated, hook, "After three changes: Ren, 26, Chef.");
  });

  test("createListState adds, moves, changes and drops the items of a list", async ({
    hydrated,
  }) => {
    const hook = "createListState";
    await focusOn(hydrated, sectionId, hook);
    const { page, press, reads, button } = hookExample(hydrated, sectionId, hook);
    const list = (text: string) => reads("List", text);

    await list("1 Rice, 2 Miso, 3 Tofu");
    await caption(hydrated, hook, "Before: three items.");
    await press("Move Tofu up");
    await list("1 Rice, 3 Tofu, 2 Miso");
    await button("One more Rice").focus();
    await page.keyboard.press("Enter");
    await list("2 Rice, 3 Tofu, 2 Miso");
    await page.keyboard.press("Enter");
    await list("3 Rice, 3 Tofu, 2 Miso");
    await press("Remove Tofu");
    await list("3 Rice, 2 Miso");
    await caption(hydrated, hook, "After a move, two more Rice and Tofu removed: two items.");
    await press("Add Nori last");
    await press("Add Soba first");
    await press("Add Kombu second");
    await list("1 Soba, 1 Kombu, 3 Rice, 2 Miso, 1 Nori");
    await press("Swap first and last");
    await list("1 Nori, 1 Kombu, 3 Rice, 2 Miso, 1 Soba");
    await press("Replace the first with Udon");
    await press("Double every amount");
    await list("2 Udon, 2 Kombu, 6 Rice, 4 Miso, 2 Soba");
    await press("Lower amounts over 2 to 2");
    await list("2 Udon, 2 Kombu, 2 Rice, 2 Miso, 2 Soba");
    await press("Drop the first");
    await press("Drop the last");
    await list("2 Kombu, 2 Rice, 2 Miso");
    await caption(hydrated, hook, "After items came, were doubled and went: three items.");
    await press("Add Nori last");
    await press("Keep amounts over 1");
    await list("2 Kombu, 2 Rice, 2 Miso");
    await press("Start over");
    await list("1 Rice, 2 Miso, 3 Tofu");
  });

  test("createSet adds a new tag, refuses one it holds and tells which ones another set shares", async ({
    hydrated,
  }) => {
    const hook = "createSet";
    await focusOn(hydrated, sectionId, hook);
    const { page, press, reads, field, example } = hookExample(hydrated, sectionId, hook);
    const tag = field("New tag");

    await reads("Tags the team uses too", "design");
    await caption(hydrated, hook, "Before: the tags are draft and design.");
    await tag.fill("Urgent");
    await page.keyboard.press("Enter");
    await reads("Tags", "draft, design, urgent");
    await reads("Tags the team uses too", "design, urgent");
    await tag.fill("draft");
    await expect
      .poll(() => example.getByText("That tag is already there", { exact: true }).count())
      .toBe(1);
    await page.keyboard.press("Enter");
    await reads("Tags", "draft, design, urgent");
    await caption(
      hydrated,
      hook,
      "After urgent and a second draft: three tags, and the second draft is refused.",
    );
    await press("Remove draft");
    await reads("Tags", "design, urgent");
    await press("Remove every tag");
    await reads("Tags", "");
  });

  test("createMap changes, adds and takes off the value of a key", async ({ hydrated }) => {
    const hook = "createMap";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, example, button } = hookExample(hydrated, sectionId, hook);
    const dishes = () =>
      example
        .getByRole("listitem")
        .evaluateAll((items) => items.map((item) => item.textContent?.match(/^\w+: \d+/)?.[0]));

    await expect.poll(dishes).toEqual(["Sushi: 4", "Ramen: 7"]);
    await caption(hydrated, hook, "Before: Sushi has 4 votes and Ramen 7.");
    await press("Vote for Sushi");
    await press("Put Tempura on the list");
    await press("Take Ramen off");
    await expect.poll(dishes).toEqual(["Sushi: 5", "Tempura: 0"]);
    expect(await button("Put Tempura on the list").isDisabled()).toBe(true);
    await caption(
      hydrated,
      hook,
      "After a vote, a new dish and one taken off: Sushi 5, Tempura 0.",
    );
    await press("Clear the list");
    await reads("Dishes", "0");
  });

  test("createQueue shows as many messages as its limit and moves the waiting ones up", async ({
    hydrated,
  }) => {
    const hook = "createQueue";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads } = hookExample(hydrated, sectionId, hook);

    await reads("Shown", "1");
    await caption(hydrated, hook, "Before: one message, and room for two.");
    for (let sent = 0; sent < 4; sent += 1) await press("Send a message");
    await reads("Shown", "1, 2");
    await reads("Waiting", "3, 4, 5");
    await press("Close message 1");
    await reads("Shown", "2, 3");
    await press("Show one more at a time");
    await reads("Shown", "2, 3, 4");
    await reads("Waiting", "5");
    await caption(
      hydrated,
      hook,
      "After four more, one closed and one more place: 2, 3 and 4 show, 5 waits.",
    );
    await press("Forget the waiting ones");
    await reads("Waiting", "");
    await press("Forget them all");
    await reads("Shown", "");
  });

  test("createUncontrolled lets the component hold a value until the app holds it, and gives it back", async ({
    hydrated,
  }) => {
    const hook = "createUncontrolled";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field } = hookExample(hydrated, sectionId, hook);

    await reads("Stars", "2");
    await reads("Held by", "the component");
    await caption(hydrated, hook, "Before: the component holds 2 stars.");
    await press("3 of 3");
    await reads("Stars", "3");
    await reads("Last request", "3, by a star");
    await field("The app holds the stars").check();
    await reads("Held by", "the app");
    await press("1 of 3");
    await reads("Stars", "1");
    await press("Clear");
    await reads("Last request", "0, by the clear button");
    await caption(hydrated, hook, "After the app took over: it holds 0 stars.");
    await field("The app holds the stars").uncheck();
    await reads("Stars", "3");
    await caption(hydrated, hook, "After the app let go: the component's own 3 stars are back.");
  });
});
