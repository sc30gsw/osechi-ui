import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, PropsOf, Reference, Rendered } from "#/spec/format.ts";

const reference = {
  props: ["value", "format", "amPmLabels", "withSeconds"],
  parts: [],
  variables: [],
  exports: [],
  factory: false,
} as const satisfies Reference;

const inABox = (props: PropsOf<"TimeValue">): Fixture =>
  fixture("Box", {}, [fixture("TimeValue", props)]);

const place = 1;

const writtenBy =
  ({ root, update }: Rendered) =>
  (props: Partial<PropsOf<"TimeValue">>): string => {
    update(props, place);
    return root.textContent;
  };

export const timeValueSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "TimeValue.value.text",
      says: "a time is written with two digits for the hour and the minute, without its seconds, and in no element of its own",
      about: "prop value",
      fixture: inABox({ value: "18:30:56" }),
      assert: (rendered) => {
        expect(rendered.root.textContent, "with seconds").toBe("18:30");
        expect(rendered.root.childElementCount, "elements").toBe(0);
        expect(writtenBy(rendered)({ value: "8:05" }), "short parts").toBe("08:05");
      },
      status: "holds",
    },
    {
      id: "TimeValue.value.date",
      says: "a Date is written as its local time",
      about: "prop value",
      fixture: inABox({ value: new Date(2021, 1, 1, 18, 30, 56) }),
      assert: (rendered) => {
        expect(rendered.root.textContent, "without seconds").toBe("18:30");
        expect(writtenBy(rendered)({ withSeconds: true }), "withSeconds").toBe("18:30:56");
      },
      status: "holds",
    },
    {
      id: "TimeValue.value.no-time",
      says: "a value with no hour or no minute writes nothing",
      about: "prop value",
      fixture: inABox({ value: "" }),
      assert: (rendered) => {
        const written = writtenBy(rendered);
        expect(rendered.root.textContent, "an empty string").toBe("");
        expect(written({ value: "18" }), "no minute").toBe("");
        expect(written({ value: "18:30" }), "a time again").toBe("18:30");
      },
      status: "holds",
    },
    {
      id: "TimeValue.format.12h",
      says: "format 12h writes the hour from 1 to 12 in as few digits as it has, then AM or PM, and format 24h or none does not",
      about: "prop format",
      fixture: inABox({ value: "18:30", format: "12h" }),
      assert: (rendered) => {
        const written = writtenBy(rendered);
        expect(rendered.root.textContent, "the evening").toBe("6:30 PM");
        expect(written({ value: "00:05" }), "midnight").toBe("12:05 AM");
        expect(written({ value: "12:00" }), "noon").toBe("12:00 PM");
        expect(written({ format: "24h" }), "24h").toBe("12:00");
        expect(written({ format: undefined }), "no format").toBe("12:00");
      },
      status: "holds",
    },
    {
      id: "TimeValue.am-pm-labels.text",
      says: "amPmLabels replace AM and PM, and none brings them back",
      about: "prop amPmLabels",
      fixture: inABox({
        value: "18:30",
        format: "12h",
        amPmLabels: { am: "morning", pm: "evening" },
      }),
      assert: (rendered) => {
        const written = writtenBy(rendered);
        expect(rendered.root.textContent, "pm").toBe("6:30 evening");
        expect(written({ value: "06:30" }), "am").toBe("6:30 morning");
        expect(written({ amPmLabels: undefined }), "no labels").toBe("6:30 AM");
      },
      status: "holds",
    },
    {
      id: "TimeValue.with-seconds.text",
      says: "withSeconds writes the seconds on both clocks, 00 where the value has none, and false leaves them out",
      about: "prop withSeconds",
      fixture: inABox({ value: "18:30", withSeconds: true }),
      assert: (rendered) => {
        const written = writtenBy(rendered);
        expect(rendered.root.textContent, "none in the value").toBe("18:30:00");
        expect(written({ value: "18:30:56", format: "12h" }), "12h").toBe("6:30:56 PM");
        expect(written({ withSeconds: false }), "false").toBe("6:30 PM");
      },
      status: "holds",
    },
  ],
};
