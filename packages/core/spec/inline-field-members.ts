import { expect } from "vite-plus/test";
import type { ComponentName, Fixture, FunctionEntry, Props, Rendered } from "#/spec/format.ts";
import { settled } from "#/spec/shared.ts";

type InlineFieldEntry = FunctionEntry<{
  readonly props: readonly ["label", "labelPosition", "description", "error", "disabled", "id"];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: readonly [];
}>;

type InlineField = {
  readonly component: ComponentName;
  readonly control: (props?: Props) => Fixture;
  readonly inputOf: (root: Element) => HTMLInputElement;
  readonly errorOn?: "input" | "track";
  readonly positionOn?: "inner" | "track";
};

type ErrorStylesEntry = FunctionEntry<{
  readonly props: readonly ["withErrorStyles"];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: readonly [];
}>;

type ErrorLook = Pick<InlineField, "component" | "control" | "inputOf">;

const labelIn = ({ at }: Pick<Rendered, "at">) => at({ part: "label" });

export function thickBorderInError({ component, control, inputOf }: ErrorLook): ErrorStylesEntry {
  return {
    id: `${component}.error.styles`,
    says: "an error gives the box a border of two pixels in the error colour, ticked or not, and with withErrorStyles={false} the box keeps its own",
    about: "prop withErrorStyles",
    status: "holds",
    fixture: control(),
    assert: ({ root, update }) => {
      const border = () =>
        ["border-top-color", "border-top-width"].map((name) => settled(inputOf(root), name));
      const own = border();
      update({ error: true });
      const wrong = border();
      expect(wrong[0], "the colour of an error").not.toBe(own[0]);
      expect(wrong[1], "the width with an error").toBe("2px");
      update({ checked: true });
      expect(border(), "ticked").toEqual(wrong);
      update({ checked: false, withErrorStyles: false });
      expect(border(), "withErrorStyles={false}").toEqual(own);
    },
  };
}

export function oneLineInError({ component, control, inputOf }: ErrorLook): ErrorStylesEntry {
  return {
    id: `${component}.error.styles`,
    says: "an error draws one line of a pixel in the error colour around the box in place of its border, chosen or not, and with withErrorStyles={false} the box keeps its own border",
    about: "prop withErrorStyles",
    status: "holds",
    fixture: control(),
    assert: ({ root, update }) => {
      const line = () =>
        ["border-top-color", "outline-style", "outline-width", "outline-offset"].map((name) =>
          settled(inputOf(root), name),
        );
      const own = line();
      const wrong = ["rgba(0, 0, 0, 0)", "solid", "1px", "0px"];
      update({ error: true });
      expect(line(), "an error").toEqual(wrong);
      update({ checked: true });
      expect(line(), "chosen").toEqual(wrong);
      update({ checked: false, withErrorStyles: false });
      expect(line(), "withErrorStyles={false}").toEqual(own);
    },
  };
}

export function inlineFieldEntries({
  component,
  control,
  inputOf,
  errorOn = "input",
  positionOn = "inner",
}: InlineField): readonly InlineFieldEntry[] {
  const marked = (root: Element) =>
    (errorOn === "input" ? inputOf(root) : inputOf(root).nextElementSibling)?.hasAttribute(
      "data-error",
    );
  const describedBy = (root: Element) => inputOf(root).getAttribute("aria-describedby");
  return [
    {
      id: `${component}.label.text`,
      says: "label shows in a <label> whose for is the input's id, and a press on it checks the input",
      about: "prop label",
      status: "holds",
      fixture: control({ label: "Agree" }),
      assert: ({ root, at }) => {
        const label = labelIn({ at });
        expect([label.localName, label.textContent], "the label").toEqual(["label", "Agree"]);
        expect(label.getAttribute("for"), "for").toBe(inputOf(root).id);
        expect(inputOf(root).id, "the id").not.toBe("");
        label.click();
        expect(inputOf(root).checked, "a press on the label").toBe(true);
      },
    },
    {
      id: `${component}.label.position`,
      says: `labelPosition writes data-label-position on the root and on ${positionOn}, right unless given, and puts the label after the control or before it`,
      about: "prop labelPosition",
      status: "holds",
      fixture: control({ label: "Agree" }),
      assert: ({ root, at, update }) => {
        const marks = () =>
          [root, at({ part: positionOn })].map((element) =>
            element.getAttribute("data-label-position"),
          );
        const labelIsAfter = () =>
          labelIn({ at }).getBoundingClientRect().left >=
          inputOf(root).getBoundingClientRect().right;
        expect([marks(), labelIsAfter()], "unset").toEqual([["right", "right"], true]);
        update({ labelPosition: "left" });
        expect([marks(), labelIsAfter()], "left").toEqual([["left", "left"], false]);
        update({ labelPosition: "right" });
        expect([marks(), labelIsAfter()], "right").toEqual([["right", "right"], true]);
      },
    },
    {
      id: `${component}.label.disabled`,
      says: "disabled writes data-disabled on the label and on its wrapper",
      about: "prop disabled",
      status: "holds",
      fixture: control({ label: "Agree" }),
      assert: ({ at, update }) => {
        const marks = () =>
          ["label", "labelWrapper"].map((part) => at({ part }).hasAttribute("data-disabled"));
        expect(marks(), "enabled").toEqual([false, false]);
        update({ disabled: true });
        expect(marks(), "disabled").toEqual([true, true]);
      },
    },
    {
      id: `${component}.label.none`,
      says: "with no label, description or error none of the three renders",
      about: "prop label",
      status: "holds",
      fixture: control(),
      assert: ({ all, update }) => {
        const shown = () =>
          ["label", "description", "error"].filter((part) => all({ part }).length > 0);
        expect(shown(), "none").toEqual([]);
        update({ label: "Agree", description: "Helps", error: "Wrong" });
        expect(shown(), "given").toEqual(["label", "description", "error"]);
      },
    },
    {
      id: `${component}.description.text`,
      says: "description shows in the description part",
      about: "prop description",
      status: "holds",
      fixture: control({ description: "Helps" }),
      assert: ({ at }) => {
        expect(at({ part: "description" }).textContent).toBe("Helps");
      },
    },
    {
      id: `${component}.error.text`,
      says: "error shows in the error part, a polite live region",
      about: "prop error",
      status: "holds",
      fixture: control({ error: "Wrong" }),
      assert: ({ at }) => {
        const error = at({ part: "error" });
        expect([error.textContent, error.getAttribute("aria-live")]).toEqual(["Wrong", "polite"]);
      },
    },
    {
      id: `${component}.error.boolean`,
      says: `error={true} marks the ${errorOn} with data-error and shows no message, and the input is described by none`,
      about: "prop error",
      status: "holds",
      fixture: control({ error: true }),
      assert: ({ root, all }) => {
        expect(marked(root), "data-error").toBe(true);
        expect(all({ part: "error" }), "the message").toEqual([]);
        expect(describedBy(root), "described by").toBeNull();
      },
    },
    {
      id: `${component}.error.data`,
      says: `an error writes data-error on the ${errorOn}, and error={false} none`,
      about: "prop error",
      status: "holds",
      fixture: control({ error: "Wrong" }),
      assert: ({ root, update }) => {
        expect(marked(root), "an error").toBe(true);
        update({ error: false });
        expect(marked(root), "false").toBe(false);
      },
    },
    {
      id: `${component}.error.invalid`,
      says: "an error writes aria-invalid on the input, no error none, and an aria-invalid of the caller's wins",
      about: "prop error",
      status: "holds",
      fixture: control({ error: "Wrong" }),
      assert: ({ root, update }) => {
        const invalid = () => inputOf(root).getAttribute("aria-invalid");
        expect(invalid(), "an error").toBe("true");
        update({ "aria-invalid": "false" });
        expect(invalid(), "the caller's").toBe("false");
        update({ "aria-invalid": undefined, error: undefined });
        expect(invalid(), "no error").toBeNull();
      },
    },
    {
      id: `${component}.described-by.messages`,
      says: "aria-describedby names the description, then the error, then the caller's own ids",
      about: "prop description",
      status: "holds",
      fixture: control({
        id: "agree",
        description: "Helps",
        error: "Wrong",
        "aria-describedby": "terms",
      }),
      assert: ({ root, at, update }) => {
        expect(describedBy(root), "together").toBe("agree-description agree-error terms");
        for (const part of ["description", "error"]) {
          expect(at({ part }).id, part).toBe(`agree-${part}`);
        }
        update({ "aria-describedby": undefined, error: undefined });
        expect(describedBy(root), "the description").toBe("agree-description");
        update({ description: undefined, error: "Wrong" });
        expect(describedBy(root), "the error").toBe("agree-error");
        update({ error: undefined, "aria-describedby": "terms" });
        expect(describedBy(root), "the caller's").toBe("terms");
      },
    },
    {
      id: `${component}.described-by.none`,
      says: "with no description, error or aria-describedby the input has no aria-describedby",
      about: "prop description",
      status: "holds",
      fixture: control({ label: "Agree" }),
      assert: ({ root }) => {
        expect(inputOf(root).hasAttribute("aria-describedby")).toBe(false);
      },
    },
    {
      id: `${component}.id.given`,
      says: "id names the input, and the label's for and the messages' ids follow it, as they follow the one the library makes with none or an empty one",
      about: "prop id",
      status: "holds",
      fixture: control({ label: "Agree", description: "Helps", error: "Wrong" }),
      assert: ({ root, at, update }) => {
        const follows = (id: string) =>
          expect([
            labelIn({ at }).getAttribute("for"),
            at({ part: "description" }).id,
            at({ part: "error" }).id,
          ]).toEqual([id, `${id}-description`, `${id}-error`]);
        const made = inputOf(root).id;
        expect(made, "the library's").not.toBe("");
        follows(made);
        update({ id: "agree" });
        expect(inputOf(root).id, "the caller's").toBe("agree");
        follows("agree");
        update({ id: "" });
        expect(inputOf(root).id, "an empty one").toBe(made);
        follows(made);
      },
    },
  ];
}
