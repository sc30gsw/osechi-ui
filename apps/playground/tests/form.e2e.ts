import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { takenName } from "#/src/form-examples/lookups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/FormSection.tsx"));

function within(scope: Locator) {
  const field = (name: string) => scope.getByLabel(name, { exact: true });
  return {
    field,
    press: (name: string) => scope.getByRole("button", { name, exact: true }).click(),
    type: (name: string, text: string) => field(name).fill(text),
    holds: (name: string, value: string) => expect.poll(() => field(name).inputValue()).toBe(value),
    says: (message: string) =>
      expect.poll(() => scope.getByText(message, { exact: true }).count()).toBeGreaterThan(0),
    silent: (message: string) =>
      expect.poll(() => scope.getByText(message, { exact: true }).count()).toBe(0),
    reads: (name: string, text: string) =>
      expect.poll(() => scope.getByRole("status", { name, exact: true }).textContent()).toBe(text),
  };
}

function driving(browser: Browser) {
  const section = inSection(playwrightPage(browser), "form");
  const drive = within(section);
  return {
    ...drive,
    choose: (topic: string) => drive.field("Form topic").selectOption(topic),
    form: (name: string) => within(section.getByRole("form", { name, exact: true })),
  };
}

describe("the Form section in a freshly hydrated page", () => {
  test("a form holds an empty submit back, sends a filled one and starts over", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { press, type, field, says, silent, reads, holds } = driving(browser);
    await caption(
      browser,
      "@osechi/form",
      "createForm: before. Nothing is filled in, and Subscribe is pressed.",
    );
    await press("Subscribe");
    await says("Enter an address such as aya@example.com");
    await says("Accept the terms to go on");
    await reads("Outcome", "held back by email and terms");
    await caption(
      browser,
      "@osechi/form",
      "createForm: after. Both messages show. Now both fields are filled in and sent.",
    );
    await type("Send it to", "aya@example.com");
    await field("I accept the terms").check();
    await silent("Enter an address such as aya@example.com");
    await press("Subscribe");
    await reads("Outcome", "sent to aya@example.com");
    await press("Start over");
    await holds("Send it to", "");
    await silent("Accept the terms to go on");
    await caption(
      browser,
      "@osechi/form",
      "createForm: Start over has emptied the form. Subscribe is pressed again.",
    );
    await press("Subscribe");
    await reads("Outcome", "held back by email and terms");
    await says("Enter an address such as aya@example.com");
    await caption(
      browser,
      "@osechi/form",
      "createForm: both messages are back, so the form's own values are empty too.",
    );
  });

  test("a field checks itself while the user types, on leaving it and through a server", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, type, field, says, silent, reads, holds } = driving(browser);
    await choose("createField");
    await caption(
      browser,
      "@osechi/form",
      "createField: before. Two letters are typed where three are asked.",
    );
    await type("Checked as you type", "ab");
    await says("Use three characters or more");
    await reads("Field dirty", "true");
    await type("Checked as you type", "abc");
    await silent("Use three characters or more");
    await caption(
      browser,
      "@osechi/form",
      "createField: after. The third letter clears the message. Now the field is reset.",
    );
    await press("Reset the field");
    await holds("Checked as you type", "");
    await reads("Field dirty", "false");
    await type("Checked when you leave", "12");
    await silent("Write it as 123-4567");
    await field("Checked when you leave").blur();
    await says("Write it as 123-4567");
    await type("Checked by a server", takenName);
    await press("Check the name");
    await says("That name is taken");
    await caption(
      browser,
      "@osechi/form",
      "createField: the second field spoke on leaving, the third after its server.",
    );
    await field("I follow the house rules").check();
    await reads("House rules", "true");
    await field("I follow the house rules").uncheck();
    await says("Tick the box");
    await caption(browser, "@osechi/form", "createField: unticking the box shows its message.");
  });

  test("commands write, reset and load the values, and watchers follow them", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, form } = driving(browser);
    await choose("Values");
    const booking = form("Booking");
    await caption(
      browser,
      "@osechi/form",
      "Values: before. The booking is empty, and Set both is pressed.",
    );
    await booking.press("Set both");
    await booking.holds("Guest", "Aya");
    await booking.press("Add a seat");
    await booking.holds("Seats", "5");
    await booking.press("Back to the start");
    await booking.holds("Guest", "");
    await booking.press("Load the booking");
    await booking.holds("Guest", "Mio");
    await booking.press("Book");
    await booking.reads("Booked", '{"guest":"Mio","seats":6}');
    await caption(
      browser,
      "@osechi/form",
      "Values: after. The booking was loaded and sent, its seats as a number.",
    );
    const order = form("Order");
    await order.reads("Total", "500");
    await order.press("Take off Kuromame");
    await order.reads("Total", "300");
    await order.press("Set the whole address");
    await order.reads("Watched city", "Lyon");
    await order.field("Send it abroad").check();
    await order.holds("Destination", "Lyon");
    await caption(
      browser,
      "@osechi/form",
      "Values: the watched total and city followed, and the box opened the last field.",
    );
  });

  test("errors start, change and clear from outside the validation", async ({ browser }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, says, silent, reads, holds } = driving(browser);
    await choose("Errors");
    await says("This card has expired");
    await caption(
      browser,
      "@osechi/form",
      "Errors: before. The form starts with an error, which the button clears.",
    );
    await press("Clear the card error");
    await silent("This card has expired");
    await press("Explain the holder");
    await says("as printed");
    await press("Refuse both");
    await says("The bank said no");
    await says("Not the holder");
    await caption(
      browser,
      "@osechi/form",
      "Errors: after. Both fields are refused. Now setValues fills in the holder.",
    );
    await press("Fill in the holder");
    await holds("Card holder", "Aya");
    await reads("Fields with an error", '["card"]');
    await caption(
      browser,
      "@osechi/form",
      "Errors: only the holder's error is gone. Now every error is cleared.",
    );
    await press("Clear every error");
    await reads("Fields with an error", "[]");
  });

  test("validation runs on submit, on change, on leaving a field and through a server", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, form } = driving(browser);
    await choose("Validation");
    const rules = form("Rules");
    await caption(browser, "@osechi/form", "Validation: before. An empty form is sent.");
    await rules.press("Register");
    await rules.says("Six characters or more");
    await rules.says("Invite someone");
    await rules.says("Give a phone number or a mail address");
    await expect
      .poll(() => rules.field("Password").evaluate((node) => node === document.activeElement))
      .toBe(true);
    await caption(
      browser,
      "@osechi/form",
      "Validation: after. Three rules spoke and focus is on the first field.",
    );
    await rules.type("Password", "secret");
    await rules.type("Password again", "secret");
    await rules.type("Phone", "1");
    await rules.press("Invite Aya");
    await rules.reads("Ready to send", "true");
    await rules.press("Register");
    await rules.reads("Registration", "sent");

    const hours = form("One function");
    await hours.press("Check the hours");
    await hours.says("Close after 9");

    const timing = form("Timing");
    await timing.type("On every change", "a");
    await timing.says("Three letters or more");
    await timing.type("On leaving", "a");
    await timing.silent("Not an address");
    await timing.field("On leaving").blur();
    await timing.says("Not an address");
    await timing.type("On leaving", "aya@example.com");
    await timing.says("Not an address");
    await timing.field("On leaving").blur();
    await timing.silent("Not an address");
    await caption(
      browser,
      "@osechi/form",
      "Validation: one field spoke on the change, the other on leaving it.",
    );
    await timing.reads("Days touched", "false");
    await timing.reads("Code touched", "false");
    await timing.field("Saturday").focus();
    await timing.reads("Days touched", "true");
    await timing.silent("Choose a day");
    await timing.field("On leaving").focus();
    await timing.says("Choose a day");
    await timing.field("PinInput 1 of 4").focus();
    await timing.reads("Code touched", "true");
    await timing.silent("Four characters");
    await timing.field("On leaving").focus();
    await timing.says("Four characters");
    await timing.field("PinInput 1 of 4").pressSequentially("1234");
    await timing.field("On leaving").focus();
    await timing.silent("Four characters");
    await timing.field("PinInput 2 of 4").press("Delete");
    await timing.field("On leaving").focus();
    await timing.says("Four characters");
    await caption(
      browser,
      "@osechi/form",
      "Validation: a group of checkboxes and a code spoke once the focus left them.",
    );

    const asking = form("Asks a server");
    await asking.type("Shop name", takenName);
    await asking.says("That name is taken");
    await asking.reads("Times asked", "1");
    await asking.type("Shop name", "mochi");
    await asking.press("Claim the name");
    await asking.reads("Claim", "mochi is yours");
    await caption(
      browser,
      "@osechi/form",
      "Validation: the server refused one name and gave the other.",
    );
  });

  test("a schema checks a form at once and through a promise", async ({ browser }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, form } = driving(browser);
    await choose("Schema validation");
    for (const [name, answers] of [
      ["Checked at once", "at once"],
      ["Checked elsewhere", "later"],
    ] as const) {
      const parcel = form(name);
      await parcel.reads("Answers", "not asked");
      await parcel.press("Ask the schema");
      await parcel.reads("Answers", answers);
      await caption(
        browser,
        "@osechi/form",
        `Schema validation, ${name}: before. An empty parcel is sent.`,
      );
      await parcel.press("Send");
      await parcel.says("Say who sends it");
      await parcel.says("Seven digits, no dash");
      await parcel.type("Sender", "Aya");
      await parcel.type("Postcode", "1234567");
      await parcel.press("Send");
      await parcel.reads("Parcel", "sent to 1234567");
      await caption(
        browser,
        "@osechi/form",
        `Schema validation, ${name}: after. A filled parcel is on its way.`,
      );
    }
  });

  test("every ready-made validator refuses a bad value and passes a good one", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, field, reads } = driving(browser);
    await choose("Validators");
    await reads("Failing", "0");
    await caption(browser, "@osechi/form", "Validators: before. No field has been checked.");
    await press("Run every validator");
    await reads("Failing", "11");
    await expect.poll(() => field("No message").getAttribute("aria-invalid")).toBe("true");
    await caption(
      browser,
      "@osechi/form",
      "Validators: after. All eleven are refused, the last with its look alone.",
    );
    await press("Fill in valid values");
    await press("Run every validator");
    await reads("Failing", "0");
    await caption(browser, "@osechi/form", "Validators: with valid values none is refused.");
  });

  test("nested objects and lists keep each value and error on its own row, and a list has a rule of its own", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, type, says, reads, holds } = driving(browser);
    await choose("Nested fields");
    await holds("Member 1", "Aya");
    await caption(browser, "@osechi/form", "Nested fields: before. Aya is first and Ren second.");
    await press("Swap the first two");
    await holds("Member 1", "Ren");
    await caption(
      browser,
      "@osechi/form",
      "Nested fields: after. Ren is first. A third member gets a name too short.",
    );
    await press("Set the lead as a whole");
    await holds("Lead's role", "Chef");
    await press("Add a member");
    await type("Member 3", "M");
    await press("Check the team");
    await says("Two letters or more");
    await reads("Team errors", '["crew.2.name"]');
    await press("Remove member 1");
    await holds("Member 2", "M");
    await reads("Team errors", '["crew.1.name"]');
    await caption(
      browser,
      "@osechi/form",
      "Nested fields: the first row is gone and the error moved up with its row.",
    );
    await press("Swap the first two");
    await reads("Team errors", '["crew.0.name"]');
    await press("Replace the first");
    await holds("Member 1", "Sota");
    await reads("Team errors", "[]");
    await caption(
      browser,
      "@osechi/form",
      "Nested fields: Sota took the place of the refused row, whose error is gone.",
    );
    await press("Remove member 1");
    await press("Remove member 1");
    await says("Keep at least one member");
    await reads("Team errors", '["crew"]');
    await caption(
      browser,
      "@osechi/form",
      "Nested fields: with no member left, the rule of the list itself refuses it at once.",
    );
    await press("Add a member");
    await reads("Team errors", "[]");
  });

  test("a form knows what was touched, changed and is being sent", async ({ browser }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, type, field, reads } = driving(browser);
    await choose("Status");
    await reads("City touched", "false");
    await reads("City dirty", "false");
    await caption(browser, "@osechi/form", "Status: before. City is neither touched nor dirty.");
    await type("City", "Nara");
    await reads("City touched", "true");
    await reads("City dirty", "true");
    await caption(
      browser,
      "@osechi/form",
      "Status: after. City is touched and dirty. Now it is saved.",
    );
    await press("Save the profile");
    await reads("Submitting", "true");
    await reads("Times saved", "1");
    await reads("Submitting", "false");
    await reads("Any dirty", "false");
    await press("Write with trigger change");
    await press("Write with trigger focus");
    await reads("Touched, trigger change", "true");
    await reads("Touched, trigger focus", "false");
    await caption(
      browser,
      "@osechi/form",
      "Status: saved and clean. A write by a button touches only the first word.",
    );
    await field("Word, trigger focus").focus();
    await reads("Touched, trigger focus", "true");
  });

  test("input props drive a text input, radios and a control of the app's own", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, field, says, reads, holds } = driving(browser);
    await choose("getInputProps");
    await says("Only you can see this");
    expect(await field("Owner").isDisabled()).toBe(true);
    await caption(
      browser,
      "@osechi/form",
      "getInputProps: before. The form waits for its values, so Owner is disabled.",
    );
    await press("Unlock with the saved box");
    await holds("Owner", "Aya");
    expect(await field("Owner").isDisabled()).toBe(false);
    await caption(
      browser,
      "@osechi/form",
      "getInputProps: after. The saved values unlocked it. Now a radio and a mark.",
    );
    await field("small").check();
    await press("3");
    await reads("Box values", '{"owner":"Aya","size":"small","marks":3}');
    await caption(
      browser,
      "@osechi/form",
      "getInputProps: the radio and the mark both wrote their value.",
    );
  });

  test("a part of the page takes one field of the form, and buttons move the focus to an input", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, type, field, holds, says, silent, reads } = driving(browser);
    const isFocused = (name: string) =>
      expect.poll(() => field(name).evaluate((node) => node === document.activeElement)).toBe(true);
    await choose("getField");
    await caption(
      browser,
      "@osechi/form",
      "getField: before. It is no gift, so an empty card is fine when it is checked.",
    );
    await press("Check Card");
    await field("It is a gift").check();
    await silent("Write the card of a gift");
    await press("Check Card");
    await says("Write the card of a gift");
    await caption(
      browser,
      "@osechi/form",
      "getField: after. For a gift, the same check refuses the empty card.",
    );
    await type("Card", "Happy new year");
    await silent("Write the card of a gift");
    await reads("Card touched", "true");
    await press("Check Mail");
    await says("Not an address");
    await press("Reset Card");
    await holds("Card", "");
    await reads("Card touched", "false");
    await says("Not an address");
    await press("Check Coupon");
    await says("No coupon");
    await caption(
      browser,
      "@osechi/form",
      "getField: only the card was reset. The coupon is a field with no form, in the same part.",
    );
    await press("Go to the mail");
    await isFocused("Mail");
    await press("Go to the size");
    await isFocused("Large");
    await caption(
      browser,
      "@osechi/form",
      "focusInput: the focus went to the mail, then past the size that is sold out to the next.",
    );
  });

  test("an input of the app's own drops its half-typed text when the form is reset or written", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, type, holds, reads } = driving(browser);
    await choose("createFormField");
    await type("Guests", "4 or");
    await holds("Guests", "4 or");
    await reads("Table", "{}");
    await caption(browser, "@osechi/form", "createFormField: before. 4 or is no number yet.");
    await press("Reset the table");
    await holds("Guests", "");
    await caption(browser, "@osechi/form", "createFormField: after. The reset emptied the field.");
    await type("Guests", "x");
    await press("A table for 4");
    await holds("Guests", "4");
    await reads("Table", '{"guests":4}');
    await caption(browser, "@osechi/form", "createFormField: the form wrote 4 over a letter.");
  });

  test("both modes show, read and write a value and keep a conditional field", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, form } = driving(browser);
    await choose("Controlled and uncontrolled");
    for (const mode of ["controlled", "uncontrolled"]) {
      const name = `${mode} form`;
      const { field, press, type, reads, holds } = form(name);
      expect(await field("Member card").count()).toBe(0);
      await caption(browser, "@osechi/form", `The ${name}: before. It has no card field.`);
      await type("Visitor", "Aya");
      await reads("Live visitor", "Aya");
      await press("Read the visitor");
      await reads("Read visitor", "Aya");
      await press("Write Ren");
      await holds("Visitor", "Ren");
      await field("Member").check();
      await holds("Member card", "");
      await caption(
        browser,
        "@osechi/form",
        `The ${name}: after. Ren is written and the card field shows.`,
      );
    }
  });

  test("a component deep in the tree uses the form of its provider", async ({ browser }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, type, says, reads } = driving(browser);
    await choose("createFormContext");
    await caption(browser, "@osechi/form", "createFormContext: before. No place is picked.");
    await press("Plan the trip");
    await says("Pick a place");
    await type("Where to", "Nara");
    await reads("Trip", "3 days in Nara");
    await caption(
      browser,
      "@osechi/form",
      "createFormContext: after. The summary, another component, shows the place.",
    );
  });

  test("buttons outside a named form change it", async ({ browser }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, says, silent, holds } = driving(browser);
    await choose("createFormActions");
    await holds("Seat holder", "");
    await caption(
      browser,
      "@osechi/form",
      "createFormActions: before. The seat is empty and the buttons sit outside.",
    );
    await press("Check the seat");
    await says("Two letters or more");
    await press("Give it to Aya");
    await holds("Seat holder", "Aya");
    await press("Refuse it");
    await says("Already taken");
    await caption(
      browser,
      "@osechi/form",
      "createFormActions: after. The buttons wrote the name and the error.",
    );
    await press("Free the seat");
    await holds("Seat holder", "");
    await silent("Already taken");
  });

  test("a form loads its values, keeps a draft over a reload and reorders its rows", async ({
    app,
    browser,
    pagePath,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, form } = driving(browser);
    await choose("Recipes");
    await caption(
      browser,
      "@osechi/form",
      "Recipes: before. The customer is not loaded and the draft is empty.",
    );
    await form("Loaded").press("Load the customer");
    await form("Loaded").holds("Customer", "aya");
    await form("Loaded").reads("Edited since loading", "false");
    await form("Courses").press("Move course 3 up");
    await form("Courses").reads("Order", "Soup, Fruit, Rice");
    await form("Courses").holds("Course 2", "Fruit");
    await form("Draft").type("Message", "See you");
    await caption(
      browser,
      "@osechi/form",
      "Recipes: after. The customer is loaded and Fruit moved up. Now the page reloads.",
    );
    await openHydrated(app, browser, pagePath);
    await focusOn(browser, "form", "@osechi/form");
    await choose("Recipes");
    await form("Draft").holds("Message", "See you");
    await caption(browser, "@osechi/form", "Recipes: the draft is still there after the reload.");
  });

  test("the inputs the library has and the browser's own write the form and reset with it", async ({
    browser,
  }) => {
    await focusOn(browser, "form", "@osechi/form");
    const { choose, press, type, field, says, reads } = driving(browser);
    await choose("All inputs");
    await caption(
      browser,
      "@osechi/form",
      "All inputs: before. Every input holds its first value.",
    );
    await press("Check the inputs");
    await says("TextInput is empty");
    await says("InputBase is empty");
    await type("TextInput", "a");
    await type("Input", "b");
    await type("InputBase", "c");
    await field("Native select").selectOption("February");
    await field("Native select with several choices").selectOption(["Monday", "Friday"]);
    await type("Native textarea", "d");
    await field("Native checkbox").check();
    await field("fast").check();
    await reads(
      "Input values",
      '{"title":"a","search":"b","memo":"c","month":"February","days":["Monday","Friday"],"letter":"d","gift":true,"speed":"fast"}',
    );
    await caption(
      browser,
      "@osechi/form",
      "All inputs: after. Each input wrote its value. Now the form is reset.",
    );
    await press("Reset the inputs");
    await reads(
      "Input values",
      '{"title":"","search":"","memo":"","month":"January","days":["Monday"],"letter":"","gift":false,"speed":"slow"}',
    );
    expect(await field("slow").isChecked()).toBe(true);
  });
});
