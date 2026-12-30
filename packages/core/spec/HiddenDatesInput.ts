import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";

const reference = {
  props: ["type", "value", "name", "form", "withTime"],
  parts: [],
  variables: [],
  exports: ["HiddenDatesInput"],
  factory: false,
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Given = PropsOf<"HiddenDatesInput">;

const noon = new Date(2022, 3, 11, 12, 30);

const inputIn = (container: HTMLElement) => {
  const input = container.querySelector("input");
  if (input === null) throw new Error("the fixture renders no input");
  return input;
};

type Sent = {
  readonly id: `HiddenDatesInput.${string}.${string}`;
  readonly says: string;
  readonly about: "prop type" | "prop value" | "prop withTime";
  readonly given: Given;
  readonly sent: string;
};

const sends = ({ id, says, about, given, sent }: Sent): Entry => ({
  id,
  says,
  about,
  fixture: fixture("HiddenDatesInput", given),
  assert: ({ container }) => {
    expect(inputIn(container).value, "the text the form sends").toBe(sent);
  },
  status: "holds",
});

export const hiddenDatesInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "HiddenDatesInput.exports.component",
      says: "the library exports HiddenDatesInput",
      about: "export HiddenDatesInput",
      fixture: fixture("HiddenDatesInput", { type: "default", value: null }),
      assert: ({ exports }) => {
        expect(typeof exports.HiddenDatesInput, "HiddenDatesInput").toBe("function");
      },
      status: "holds",
    },
    {
      id: "HiddenDatesInput.name.sends",
      says: "a form around it sends the dates under its name",
      about: "prop name",
      fixture: fixture("Box", {}, [
        fixture("HiddenDatesInput", { type: "default", value: "2022-04-11", name: "visit" }),
      ]),
      assert: ({ root, container }) => {
        const form = document.createElement("form");
        container.append(form);
        form.append(root);
        expect([...new FormData(form)], "what the form sends").toEqual([["visit", "2022-04-11"]]);
        expect(inputIn(container).type, "the type of the input").toBe("hidden");
      },
      status: "holds",
    },
    {
      id: "HiddenDatesInput.form.outside",
      says: "form names the form it belongs to, so it can stand outside of it",
      about: "prop form",
      fixture: fixture("HiddenDatesInput", {
        type: "default",
        value: "2022-04-11",
        name: "visit",
        form: "booking",
      }),
      assert: ({ container }) => {
        const form = document.createElement("form");
        form.id = "booking";
        container.append(form);
        expect(new FormData(form).get("visit"), "what the form sends").toBe("2022-04-11");
      },
      status: "holds",
    },
    sends({
      id: "HiddenDatesInput.type.default",
      says: "one date is sent as YYYY-MM-DD, also when a Date holds it",
      about: "prop type",
      given: { type: "default", value: noon },
      sent: "2022-04-11",
    }),
    sends({
      id: "HiddenDatesInput.type.multiple",
      says: "several dates are separated by a comma and a space, in the order given, and an empty one is left out",
      about: "prop type",
      given: { type: "multiple", value: ["2022-05-11", null, noon] },
      sent: "2022-05-11, 2022-04-11",
    }),
    sends({
      id: "HiddenDatesInput.type.range",
      says: "the two dates of a range are separated by a dash",
      about: "prop type",
      given: { type: "range", value: [noon, "2022-05-11"] },
      sent: "2022-04-11 – 2022-05-11",
    }),
    sends({
      id: "HiddenDatesInput.value.range-without-end",
      says: "a range with no end yet sends its start and the dash",
      about: "prop value",
      given: { type: "range", value: ["2022-04-11", null] },
      sent: "2022-04-11 –",
    }),
    sends({
      id: "HiddenDatesInput.value.range-without-start",
      says: "a range with no start sends an empty text",
      about: "prop value",
      given: { type: "range", value: [null, "2022-05-11"] },
      sent: "",
    }),
    sends({
      id: "HiddenDatesInput.value.none",
      says: "no date sends an empty text",
      about: "prop value",
      given: { type: "default", value: null },
      sent: "",
    }),
    sends({
      id: "HiddenDatesInput.value.no-dates",
      says: "an empty list sends an empty text",
      about: "prop value",
      given: { type: "multiple", value: [] },
      sent: "",
    }),
    sends({
      id: "HiddenDatesInput.value.no-date-at-all",
      says: "a text that is no date sends an empty text",
      about: "prop value",
      given: { type: "default", value: "soon" },
      sent: "",
    }),
    sends({
      id: "HiddenDatesInput.type.one-date-as-several",
      says: "a single date under multiple counts as none, as while the type changes before the value",
      about: "prop type",
      given: { type: "multiple", value: "2022-04-11" } as unknown as Given,
      sent: "",
    }),
    sends({
      id: "HiddenDatesInput.type.one-date-as-range",
      says: "a single date under range counts as none",
      about: "prop type",
      given: { type: "range", value: "2022-04-11" } as unknown as Given,
      sent: "",
    }),
    sends({
      id: "HiddenDatesInput.type.several-as-one",
      says: "several dates under default count as none",
      about: "prop type",
      given: { type: "default", value: ["2022-04-11", "2022-05-11"] } as unknown as Given,
      sent: "",
    }),
    {
      id: "HiddenDatesInput.value.live",
      says: "the text follows the value",
      about: "prop value",
      fixture: fixture("HiddenDatesInput", { type: "default", value: "2022-04-11" }),
      assert: ({ container, update }) => {
        update({ value: "2022-04-12" });
        expect(inputIn(container).value, "the text the form sends").toBe("2022-04-12");
      },
      status: "holds",
    },
    sends({
      id: "HiddenDatesInput.with-time.multiple",
      says: "withTime adds the time as HH:mm:ss, midnight for a date without one",
      about: "prop withTime",
      given: { type: "multiple", value: [noon, "2022-05-11"], withTime: true },
      sent: "2022-04-11 12:30:00, 2022-05-11 00:00:00",
    }),
    sends({
      id: "HiddenDatesInput.with-time.range",
      says: "withTime writes both dates of a range with their times",
      about: "prop withTime",
      given: { type: "range", value: [noon, "2022-05-11 08:15:00"], withTime: true },
      sent: "2022-04-11 12:30:00 – 2022-05-11 08:15:00",
    }),
  ],
};
