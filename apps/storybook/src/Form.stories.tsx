import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { draftKey } from "../../playground/src/form-examples/draft-key.ts";
import { formTopics } from "../../playground/src/form-examples/form-topics.ts";
import { takenName } from "../../playground/src/form-examples/lookups.ts";

const meta = {
  title: "Form",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;
type PlayContext = Parameters<NonNullable<Story["play"]>>[0];
type Within = ReturnType<typeof within>;

function shows(topic: keyof typeof formTopics): NonNullable<Story["render"]> {
  const Example = formTopics[topic];
  return (args) => (
    <Box {...args}>
      <Example />
    </Box>
  );
}

function driven(
  { canvas, userEvent }: PlayContext,
  scope: Within = within(canvas.getByRole("form")),
) {
  const field = (name: string) =>
    scope.getByLabelText(name, { selector: "input, select, textarea" });
  return {
    field,
    press: (name: string) => userEvent.click(scope.getByRole("button", { name })),
    type: async (name: string, text: string) => {
      await userEvent.clear(field(name));
      if (text !== "") await userEvent.type(field(name), text);
    },
    click: (name: string) => userEvent.click(field(name)),
    leave: () => userEvent.tab(),
    holds: (name: string, value: string) => waitFor(() => expect(field(name)).toHaveValue(value)),
    says: (name: string, message: string) =>
      waitFor(() => expect(field(name)).toHaveAccessibleDescription(message)),
    reads: (name: string, text: string) =>
      waitFor(() => expect(scope.getByRole("status", { name }).textContent).toBe(text)),
  };
}

function inForm(context: PlayContext, name: string) {
  return driven(context, within(context.canvas.getByRole("form", { name })));
}

export const CreateForm: Story = {
  render: shows("createForm"),
  play: async (context) => {
    const { press, type, click, holds, says, reads } = driven(context);
    await press("Subscribe");
    await says("Send it to", "Enter an address such as aya@example.com");
    await says("I accept the terms", "Accept the terms to go on");
    await reads("Outcome", "held back by email and terms");
    await type("Send it to", "aya@example.com");
    await says("Send it to", "");
    await click("I accept the terms");
    await press("Subscribe");
    await reads("Outcome", "sent to aya@example.com");
    await press("Start over");
    await holds("Send it to", "");
    await press("Subscribe");
    await reads("Outcome", "held back by email and terms");
    await says("Send it to", "Enter an address such as aya@example.com");
  },
};

export const CreateField: Story = {
  render: shows("createField"),
  play: async (context) => {
    const { press, type, click, leave, holds, says, reads } = driven(
      context,
      within(context.canvasElement),
    );
    await type("Checked as you type", "ab");
    await says("Checked as you type", "Use three characters or more");
    await type("Checked as you type", "abc");
    await says("Checked as you type", "");
    await reads("Field value", "abc");
    await reads("Field touched", "true");
    await reads("Field dirty", "true");
    await press("Forget the visit");
    await reads("Field touched", "false");
    await press("Reset the field");
    await holds("Checked as you type", "");
    await reads("Field dirty", "false");

    const kept = "The message stays until you leave the field again";
    await type("Checked when you leave", "12");
    await says("Checked when you leave", kept);
    await leave();
    await says("Checked when you leave", `Write it as 123-4567 ${kept}`);
    await type("Checked when you leave", "123-4567");
    await says("Checked when you leave", `Write it as 123-4567 ${kept}`);
    await leave();
    await says("Checked when you leave", kept);

    await type("Checked by a server", takenName);
    await press("Check the name");
    await says("Checked by a server", "That name is taken");
    await click("I follow the house rules");
    await reads("House rules", "true");
    await click("I follow the house rules");
    await says("I follow the house rules", "Tick the box");
  },
};

export const Values: Story = {
  render: shows("Values"),
  play: async (context) => {
    const booking = inForm(context, "Booking");
    await booking.press("Set both");
    await booking.holds("Guest", "Aya");
    await booking.reads("Last change of guest", " to Aya");
    await booking.press("Add a seat");
    await booking.holds("Seats", "5");
    await booking.press("Change where reset goes");
    await booking.holds("Seats", "5");
    await booking.press("Back to the start");
    await booking.holds("Guest", "Ren");
    await booking.press("Load the booking");
    await booking.holds("Guest", "Mio");
    await booking.type("Guest", " Mio ");
    await booking.press("Book");
    await booking.reads("Booked", '{"guest":"Mio","seats":6}');

    const order = inForm(context, "Order");
    await order.type("Note for the kitchen", "a");
    await order.reads("Watched note", '"" to "a", dirty');
    await order.press("Take off Kuromame");
    await order.reads("Total", "300");
    await order.press("Add Datemaki");
    await order.reads("Total", "750");
    await order.press("Set the whole address");
    await order.reads("Watched city", "Lyon");
    await order.click("Send it abroad");
    await order.holds("Destination", "Lyon");
  },
};

export const Errors: Story = {
  render: shows("Errors"),
  play: async (context) => {
    const { press, says, reads, holds } = driven(context);
    await says("Card number", "This card has expired");
    await press("Clear the card error");
    await says("Card number", "");
    await press("Explain the holder");
    await says("Card holder", "Write it as printed");
    await press("Refuse both");
    await says("Card number", "The bank said no");
    await says("Card holder", "Not the holder");
    await press("Fill in the holder");
    await holds("Card holder", "Aya");
    await says("Card holder", "");
    await says("Card number", "The bank said no");
    await press("Clear every error");
    await reads("Fields with an error", "[]");
  },
};

export const Validation: Story = {
  render: shows("Validation"),
  play: async (context) => {
    const { canvas } = context;
    const rules = inForm(context, "Rules");
    await rules.type("Password", "abc");
    await rules.press("Register");
    await rules.reads("Registration", "held back by password, repeated, contact, guests");
    await waitFor(() => expect(rules.field("Password")).toHaveFocus());
    await rules.says("Password again", "Not the same password");
    await expect(canvas.getByText("Invite someone")).toBeVisible();
    await expect(canvas.getByText("Give a phone number or a mail address")).toBeVisible();
    await rules.reads("Ready to send", "false");
    await rules.type("Password", "secret");
    await rules.type("Password again", "secret");
    await rules.type("Mail", "aya@example.com");
    await rules.press("Invite Aya");
    await rules.reads("Ready to send", "true");
    await rules.press("Register");
    await rules.reads("Registration", "sent");

    const hours = inForm(context, "One function");
    await hours.press("Check the hours");
    await hours.says("Closes at", "Close after 9");

    const timing = inForm(context, "Timing");
    await timing.type("On every change", "a");
    await timing.says("On every change", "Three letters or more");
    await timing.type("Place 2, on every change", "a");
    await timing.says("Place 2, on every change", "Three letters or more");
    await timing.type("On leaving", "a");
    await timing.says("On leaving", "");
    await timing.leave();
    await timing.says("On leaving", "Not an address");
    await timing.type("On leaving", "aya@example.com");
    await timing.says("On leaving", "Not an address");
    await timing.leave();
    await timing.says("On leaving", "");

    const asking = inForm(context, "Asks a server");
    await asking.type("Shop name", takenName);
    await asking.reads("Validating", "true");
    await asking.says("Shop name", "That name is taken");
    await asking.reads("Times asked", "1");
    await asking.type("Shop name", "mochi");
    await asking.press("Claim the name");
    await asking.reads("Claim", "mochi is yours");
  },
};

export const SchemaValidation: Story = {
  render: shows("Schema validation"),
  play: async (context) => {
    for (const [name, answers] of [
      ["Checked at once", "at once"],
      ["Checked elsewhere", "later"],
    ] as const) {
      const parcel = inForm(context, name);
      await parcel.reads("Answers", "not asked");
      await parcel.press("Ask the schema");
      await parcel.reads("Answers", answers);
      await parcel.press("Send");
      await parcel.says("Sender", "Say who sends it");
      await parcel.says("Postcode", "Seven digits, no dash");
      await parcel.type("Sender", "Aya");
      await parcel.type("Postcode", "1234567");
      await parcel.press("Send");
      await parcel.reads("Parcel", "sent to 1234567");
    }
  },
};

export const Validators: Story = {
  render: shows("Validators"),
  play: async (context) => {
    const { field, press, says, reads } = driven(context);
    await press("Run every validator");
    await reads("Failing", "11");
    await says("isEmail", "Not an address");
    await says("matchesField", "Not the same as hasLength");
    await says("No message", "");
    await expect(field("No message")).toBeInvalid();
    await press("Fill in valid values");
    await press("Run every validator");
    await reads("Failing", "0");
    await expect(field("No message")).toBeValid();
  },
};

export const NestedFields: Story = {
  render: shows("Nested fields"),
  play: async (context) => {
    const { field, press, type, holds, says, reads } = driven(context);
    await press("Check the team");
    await says("Lead's name", "Two letters or more");
    await press("Set the lead as a whole");
    await holds("Lead's name", "Mio");
    await says("Lead's name", "");
    await press("Swap the first two");
    await holds("Member 1", "Ren");
    await press("Replace the first");
    await holds("Member 1", "Sota");
    await press("Add a member");
    await type("Member 3", "M");
    await press("Check the team");
    await says("Member 3", "Two letters or more");
    await press("Remove member 1");
    await says("Member 2", "Two letters or more");
    await reads("Team errors", '["crew.1.name"]');
    await press("Check the team");
    await waitFor(() => expect(field("Member 2")).toHaveFocus());
  },
};

export const Status: Story = {
  render: shows("Status"),
  play: async (context) => {
    const profile = inForm(context, "Profile");
    await profile.reads("City touched", "false");
    await profile.reads("Any touched", "true");
    await profile.type("City", "Nara");
    await profile.reads("City touched", "true");
    await profile.reads("City dirty", "true");
    await profile.press("Reset dirty");
    await profile.reads("City dirty", "false");
    await expect(
      within(context.canvasElement).getByRole("button", { name: "Save the profile" }),
    ).toBeDisabled();
    await profile.type("City", "Osaka");
    await profile.reads("City dirty", "true");
    await profile.press("Reset touched");
    await profile.reads("Any touched", "false");
    await profile.press("Save the profile");
    await profile.reads("Submitting", "true");
    await profile.reads("Times saved", "1");
    await profile.reads("Submitting", "false");
    await profile.reads("Any dirty", "false");

    const touch = driven(context, within(context.canvasElement));
    await touch.press("Write with trigger change");
    await touch.press("Write with trigger focus");
    await touch.reads("Touched, trigger change", "true");
    await touch.reads("Touched, trigger focus", "false");
    await touch.click("Word, trigger focus");
    await touch.reads("Touched, trigger focus", "true");
  },
};

export const GetInputProps: Story = {
  render: shows("getInputProps"),
  play: async (context) => {
    const { field, press, click, holds, says, reads } = driven(context);
    await expect(field("Owner")).toBeDisabled();
    await press("Unlock with the saved box");
    await holds("Owner", "Aya");
    await says("Owner", "Only you can see this");
    await waitFor(() => expect(field("Owner")).toBeEnabled());
    await expect(field("large")).toBeChecked();
    await click("small");
    await press("3");
    await reads("Box values", '{"owner":"Aya","size":"small","marks":3}');
  },
};

export const ControlledAndUncontrolled: Story = {
  render: shows("Controlled and uncontrolled"),
  play: async (context) => {
    for (const mode of ["controlled", "uncontrolled"]) {
      const { type, press, click, holds, reads } = inForm(context, `${mode} form`);
      await type("Visitor", "Aya");
      await reads("Live visitor", "Aya");
      await press("Read the visitor");
      await reads("Read visitor", "Aya");
      await press("Write Ren");
      await holds("Visitor", "Ren");
      await click("Member");
      await holds("Member card", "");
    }
  },
};

export const CreateFormContext: Story = {
  render: shows("createFormContext"),
  play: async (context) => {
    const { press, type, says, reads } = driven(context);
    await press("Plan the trip");
    await says("Where to", "Pick a place");
    await type("Where to", "Nara");
    await reads("Trip", "3 days in Nara");
  },
};

export const CreateFormActions: Story = {
  render: shows("createFormActions"),
  play: async (context) => {
    const { press, holds, says } = driven(context, within(context.canvasElement));
    await press("Check the seat");
    await says("Seat holder", "Two letters or more");
    await press("Give it to Aya");
    await holds("Seat holder", "Aya");
    await press("Refuse it");
    await says("Seat holder", "Already taken");
    await press("Free the seat");
    await holds("Seat holder", "");
    await says("Seat holder", "");
  },
};

export const Recipes: Story = {
  render: shows("Recipes"),
  beforeEach: () => {
    localStorage.setItem(draftKey, "Dear Aya");
    return () => localStorage.removeItem(draftKey);
  },
  play: async (context) => {
    const loaded = inForm(context, "Loaded");
    await loaded.press("Load the customer");
    await loaded.holds("Customer", "aya");
    await loaded.reads("Edited since loading", "false");

    const draft = inForm(context, "Draft");
    await draft.holds("Message", "Dear Aya");
    await draft.type("Message", "See you");
    await waitFor(() => expect(localStorage.getItem(draftKey)).toBe("See you"));

    const courses = inForm(context, "Courses");
    await courses.press("Move course 3 up");
    await courses.reads("Order", "Soup, Fruit, Rice");
    await courses.holds("Course 2", "Fruit");
  },
};

const untouchedInputs = JSON.stringify({
  title: "",
  search: "",
  memo: "",
  month: "January",
  days: ["Monday"],
  letter: "",
  gift: false,
  speed: "slow",
});

export const GetField: Story = {
  render: shows("getField"),
  play: async (context) => {
    const { field, press, click, type, holds, says, reads } = driven(context);
    await press("Check Card");
    await says("Card", "");
    await click("It is a gift");
    await press("Check Card");
    await says("Card", "Write the card of a gift");
    await type("Card", "Happy new year");
    await says("Card", "");
    await reads("Card touched", "true");
    await press("Check Mail");
    await says("Mail", "Not an address");
    await press("Reset Card");
    await holds("Card", "");
    await reads("Card touched", "false");
    await says("Mail", "Not an address");
    await press("Check Coupon");
    await says("Coupon", "No coupon");
    await press("Go to the mail");
    await expect(field("Mail")).toHaveFocus();
    await press("Go to the size");
    await expect(field("Large")).toHaveFocus();
  },
};

export const CreateFormField: Story = {
  render: shows("createFormField"),
  play: async (context) => {
    const { press, type, holds, reads } = driven(context);
    await type("Guests", "4 or");
    await reads("Table", "{}");
    await press("Reset the table");
    await holds("Guests", "");
    await press("A table for 4");
    await holds("Guests", "4");
  },
};

export const AllInputs: Story = {
  render: shows("All inputs"),
  play: async (context) => {
    const { field, press, click, type, says, reads } = driven(context);
    await press("Check the inputs");
    await says("TextInput", "TextInput is empty");
    await expect(field("Input")).toBeInvalid();
    await says("InputBase", "InputBase is empty");
    await type("TextInput", "a");
    await type("Input", "b");
    await type("InputBase", "c");
    await context.userEvent.selectOptions(field("Native select"), "February");
    await context.userEvent.selectOptions(field("Native select with several choices"), "Friday");
    await type("Native textarea", "d");
    await click("Native checkbox");
    await click("fast");
    await reads(
      "Input values",
      JSON.stringify({
        title: "a",
        search: "b",
        memo: "c",
        month: "February",
        days: ["Monday", "Friday"],
        letter: "d",
        gift: true,
        speed: "fast",
      }),
    );
    await press("Reset the inputs");
    await waitFor(() => expect(field("slow")).toBeChecked());
    await waitFor(() =>
      expect(field("Native select with several choices")).toHaveValue(["Monday"]),
    );
    await reads("Input values", untouchedInputs);
  },
};
