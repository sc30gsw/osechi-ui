import { expect } from "vite-plus/test";
import { exportedFunction, fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  Address,
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "controller",
    "value",
    "defaultValue",
    "onChange",
    "onValueCommit",
    "onValueRevert",
    "editing",
    "defaultEditing",
    "onEditingChange",
    "activationMode",
    "submitMode",
    "selectOnFocus",
    "multiline",
    "autosize",
    "minRows",
    "maxRows",
    "placeholder",
    "disabled",
    "readOnly",
    "required",
    "maxLength",
    "name",
    "finalFocusRef",
  ],
  parts: ["root"],
  variables: [],
  exports: [
    "EditableArea",
    "EditablePreview",
    "EditableInput",
    "EditableTextarea",
    "EditableControl",
    "EditableEditTrigger",
    "EditableSubmitTrigger",
    "EditableCancelTrigger",
    "Editable.Area",
    "Editable.Preview",
    "Editable.Input",
    "Editable.Textarea",
    "Editable.Control",
    "Editable.EditTrigger",
    "Editable.SubmitTrigger",
    "Editable.CancelTrigger",
  ],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const rootOf = <Of extends string>(of: Of) => ({ of, part: "root" }) as const;
const preview = rootOf("Editable.Preview");
const field = rootOf("Editable.Input");
const lines = rootOf("Editable.Textarea");
const edit = rootOf("Editable.EditTrigger");
const submit = rootOf("Editable.SubmitTrigger");
const cancel = rootOf("Editable.CancelTrigger");

const heard: string[] = [];
const hears = {
  onChange: (value: string) => void heard.push(`change ${value}`),
  onEditingChange: (editing: boolean) => void heard.push(`editing ${editing}`),
  onValueCommit: (value: string) => void heard.push(`commit ${value}`),
  onValueRevert: (value: string) => void heard.push(`revert ${value}`),
};
const heardSince = () => heard.splice(0);

const shows = ({ all }: Rendered, address: Address) => all(address).length > 0;

const typed = (rendered: Rendered, address: Address, text: string) => {
  const element = rendered.at(address) as HTMLInputElement | HTMLTextAreaElement;
  element.value = text;
  element.dispatchEvent(new InputEvent("input", { bubbles: true }));
  rendered.update({});
};

const keyed = (
  rendered: Rendered,
  address: Address,
  key: string,
  given: KeyboardEventInit = {},
) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...given });
  rendered.at(address).dispatchEvent(event);
  rendered.update({});
  return event.defaultPrevented;
};

const clicked = (rendered: Rendered, address: Address) => {
  rendered.at(address).click();
  rendered.update({});
};

const custom = (props: Props, more: readonly Fixture[] = []): Fixture =>
  unbuilt("Editable", { defaultValue: "Tea", ...props }, [
    fixture("Editable.Preview", {}),
    fixture("Editable.Input", {}),
    fixture("Editable.EditTrigger", {}, "Edit"),
    fixture("Editable.SubmitTrigger", {}, "Save"),
    fixture("Editable.CancelTrigger", {}, "Cancel"),
    ...more,
  ]);

const rowsShown = (rendered: Rendered) => {
  const element = rendered.at(lines);
  const { lineHeight, paddingTop, paddingBottom } = getComputedStyle(element);
  const text = element.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
  return Math.round(text / (parseFloat(lineHeight) || text));
};

const rowsHeld = (prop: "minRows" | "maxRows", says: string, value: string): Entry => ({
  id: `Editable.multiline.${prop === "minRows" ? "min" : "max"}-rows`,
  says,
  about: `prop ${prop}`,
  fixture: unbuilt("Editable", {
    autosize: true,
    defaultEditing: true,
    defaultValue: value,
    multiline: true,
    style: { "line-height": "30px" },
  }),
  assert: async (rendered) => {
    for (const rows of [3, 4]) {
      rendered.update({ [prop]: rows });
      await expect.poll(() => rowsShown(rendered), { message: prop }).toBe(rows);
    }
  },
  status: "holds",
});

const escapeKept = (id: string, what: string, multiline: boolean): Entry => ({
  id: `Editable.cancel.kept-by-${id}`,
  says: `${what} has data-osechi-stop-propagation="true", so a layer around it leaves the Escape to it`,
  about: "prop multiline",
  fixture: unbuilt("Editable", { defaultEditing: true, multiline }),
  assert: ({ at }) => {
    const mark = at(multiline ? lines : field).getAttribute("data-osechi-stop-propagation");
    expect(mark, "the mark").toBe("true");
  },
  status: "holds",
});

const entries: readonly Entry[] = [
  {
    id: "Editable.preview.text",
    says: "it shows its text in a preview, which is a button in the tab order, and not the field",
    about: "prop defaultValue",
    fixture: unbuilt("Editable", { defaultValue: "Tea", "aria-label": "Drink" }),
    assert: async (rendered) => {
      const button = rendered.at(preview);
      expect(button.textContent, "its text").toBe("Tea");
      expect(button.getAttribute("role"), "role").toBe("button");
      expect(button.tabIndex, "tabindex").toBe(0);
      expect(shows(rendered, field), "the field").toBe(false);
      expect(await rendered.axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Editable.value.held",
    says: "value holds the text, and an edit that the app does not take leaves it",
    about: "prop value",
    fixture: unbuilt("Editable", { value: "Tea" }),
    assert: (rendered) => {
      clicked(rendered, preview);
      typed(rendered, field, "Milk");
      keyed(rendered, field, "Enter");
      expect(rendered.at(preview).textContent, "not taken").toBe("Tea");
      rendered.update({ value: "Water" });
      expect(rendered.at(preview).textContent, "given").toBe("Water");
    },
    status: "holds",
  },
  {
    id: "Editable.value.on-change",
    says: "onChange hears the text at each change in the field, and not of a value the app gives",
    about: "prop onChange",
    fixture: unbuilt("Editable", { defaultEditing: true, onChange: hears.onChange }),
    assert: (rendered) => {
      heardSince();
      typed(rendered, field, "Te");
      typed(rendered, field, "Tea");
      expect(heardSince(), "typed").toEqual(["change Te", "change Tea"]);
      rendered.update({ value: "Water" });
      expect(heardSince(), "given").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Editable.editing.held",
    says: "editing holds whether the field shows, and a press that the app does not take leaves the preview",
    about: "prop editing",
    fixture: unbuilt("Editable", { defaultValue: "Tea", editing: false }),
    assert: (rendered) => {
      clicked(rendered, preview);
      expect(shows(rendered, field), "not taken").toBe(false);
      rendered.update({ editing: true });
      expect(shows(rendered, field), "true").toBe(true);
      expect(shows(rendered, preview), "the preview").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Editable.editing.default",
    says: "with defaultEditing the field shows from the start",
    about: "prop defaultEditing",
    fixture: unbuilt("Editable", { defaultEditing: true, defaultValue: "Tea" }),
    assert: (rendered) => {
      expect((rendered.at(field) as HTMLInputElement).value, "the field").toBe("Tea");
      keyed(rendered, field, "Enter");
      expect(shows(rendered, field), "after Enter").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Editable.editing.on-change",
    says: "onEditingChange hears true as an edit starts and false as it ends",
    about: "prop onEditingChange",
    fixture: unbuilt("Editable", {
      defaultValue: "Tea",
      onEditingChange: hears.onEditingChange,
    }),
    assert: (rendered) => {
      heardSince();
      clicked(rendered, preview);
      expect(heardSince(), "a press").toEqual(["editing true"]);
      keyed(rendered, field, "Escape");
      expect(heardSince(), "Escape").toEqual(["editing false"]);
    },
    status: "holds",
  },
  {
    id: "Editable.preview.name",
    says: "the preview is named by the label and then its text, so that a name never hides the text, and an aria-label of its own wins",
    about: "part root",
    fixture: unbuilt("Editable", { defaultValue: "Tea", "aria-label": "Drink" }),
    assert: async (rendered) => {
      const shown = rendered.at(preview);
      const name = (attribute: string) => shown.getAttribute(attribute);
      expect(name("aria-label"), "aria-label").toBe("Drink Tea");
      rendered.update({ value: "", placeholder: "None" });
      expect(name("aria-label"), "with a placeholder").toBe("Drink None");
      rendered.update({
        "aria-label": undefined,
        "aria-labelledby": "label",
        "aria-describedby": "hint",
      });
      expect(name("aria-label"), "no aria-label").toBeNull();
      expect(name("aria-labelledby"), "aria-labelledby").toBe(`label ${shown.id}`);
      expect(shown.id, "its id").not.toBe("");
      expect(name("aria-describedby"), "aria-describedby").toBe("hint");
    },
    status: "holds",
  },
  {
    id: "Editable.preview.not-pressable",
    says: "with activationMode none or readOnly the preview is no button, with disabled it is a disabled one, and in each it takes no focus, starts no edit and has no accessibility violations, and data attributes name the state",
    about: "prop activationMode",
    fixture: unbuilt("Editable", { defaultValue: "Tea", "aria-label": "Drink" }),
    assert: async (rendered) => {
      const states: readonly (readonly [Props, string | undefined])[] = [
        [{ activationMode: "none" }, undefined],
        [{ activationMode: undefined, disabled: true }, "data-disabled"],
        [{ disabled: undefined, readOnly: true }, "data-read-only"],
      ];
      for (const [props, attribute] of states) {
        rendered.update(props);
        const shown = rendered.at(preview);
        const disabled = attribute === "data-disabled";
        expect(shown.getAttribute("role"), "role").toBe(disabled ? "button" : null);
        expect(shown.getAttribute("aria-disabled"), "aria-disabled").toBe(disabled ? "true" : null);
        expect(shown.hasAttribute("tabindex"), "tabindex").toBe(false);
        if (attribute !== undefined) expect(shown.hasAttribute(attribute), attribute).toBe(true);
        clicked(rendered, preview);
        expect(shows(rendered, field), "the field").toBe(false);
        expect(await rendered.axe(), "axe").toEqual([]);
      }
    },
    status: "holds",
  },
  {
    id: "Editable.activation.modes",
    says: "a focus, a click or a double click starts the edit by activationMode, and Enter and Space start it in each",
    about: "prop activationMode",
    fixture: unbuilt("Editable", { defaultValue: "Tea", submitMode: "none" }),
    assert: (rendered) => {
      const press = (event: string) => {
        rendered
          .at(preview)
          .dispatchEvent(new MouseEvent(event, { bubbles: true, cancelable: true }));
        rendered.update({});
      };
      const starts = (act: () => void) => {
        act();
        const started = shows(rendered, field);
        if (started) keyed(rendered, field, "Escape");
        return started;
      };
      const each = (activationMode: string) => {
        rendered.update({ activationMode });
        const ways = {
          click: starts(() => press("click")),
          dblclick: starts(() => press("dblclick")),
          enter: starts(() => keyed(rendered, preview, "Enter")),
          space: starts(() => keyed(rendered, preview, " ")),
          other: starts(() => keyed(rendered, preview, "a")),
        };
        return Object.keys(ways).filter((way) => ways[way as keyof typeof ways]);
      };
      expect(each("focus"), "focus").toEqual(["click", "enter", "space"]);
      expect(each("click"), "click").toEqual(["click", "enter", "space"]);
      expect(each("dblclick"), "dblclick").toEqual(["dblclick", "enter", "space"]);
    },
    status: "holds",
  },
  {
    id: "Editable.submit.enter",
    says: "Enter submits and submits no form around it, each change and the submit are told, and the preview shows the new text",
    about: "prop onValueCommit",
    fixture: unbuilt("Editable", { defaultValue: "Tea", ...hears }),
    assert: (rendered) => {
      heardSince();
      clicked(rendered, preview);
      typed(rendered, field, "Milk");
      expect(keyed(rendered, field, "Enter"), "the key is prevented").toBe(true);
      expect(heardSince(), "the calls").toEqual([
        "editing true",
        "change Milk",
        "editing false",
        "commit Milk",
      ]);
      expect(rendered.at(preview).textContent, "the text").toBe("Milk");
    },
    status: "holds",
  },
  {
    id: "Editable.submit.unchanged",
    says: "a submit without a change commits the same text",
    about: "prop onValueCommit",
    fixture: unbuilt("Editable", { defaultValue: "Tea", ...hears }),
    assert: (rendered) => {
      heardSince();
      clicked(rendered, preview);
      keyed(rendered, field, "Enter");
      expect(heardSince(), "the calls").toEqual(["editing true", "editing false", "commit Tea"]);
    },
    status: "holds",
  },
  {
    id: "Editable.submit.enter-not-taken",
    says: "with submitMode blur or none Enter is left to the page and the edit goes on",
    about: "prop submitMode",
    fixture: unbuilt("Editable", { defaultValue: "Tea", defaultEditing: true }),
    assert: (rendered) => {
      for (const submitMode of ["blur", "none"]) {
        rendered.update({ submitMode });
        expect(keyed(rendered, field, "Enter"), `${submitMode}: prevented`).toBe(false);
        expect(shows(rendered, field), `${submitMode}: the field`).toBe(true);
      }
    },
    status: "holds",
  },
  {
    id: "Editable.cancel.escape",
    says: "Escape gives back the text the edit started with, tells both, and is prevented",
    about: "prop onValueRevert",
    fixture: unbuilt("Editable", { defaultValue: "Tea", submitMode: "none", ...hears }),
    assert: (rendered) => {
      clicked(rendered, preview);
      typed(rendered, field, "Milk");
      heardSince();
      expect(keyed(rendered, field, "Escape"), "the key is prevented").toBe(true);
      expect(heardSince(), "the calls").toEqual(["editing false", "change Tea", "revert Tea"]);
      expect(rendered.at(preview).textContent, "the text").toBe("Tea");
    },
    status: "holds",
  },
  escapeKept("one-line", "a field of one line", false),
  escapeKept("lines", "a field of several lines", true),
  {
    id: "Editable.keys.composing",
    says: "the Enter and the Escape of an input method neither submit nor cancel",
    about: "prop submitMode",
    fixture: unbuilt("Editable", { defaultEditing: true }),
    assert: (rendered) => {
      for (const key of ["Enter", "Escape"]) {
        for (const composing of [{ isComposing: true }, { keyCode: 229 }]) {
          expect(keyed(rendered, field, key, composing), `${key}: prevented`).toBe(false);
          expect(shows(rendered, field), `${key}: the field`).toBe(true);
        }
      }
    },
    status: "holds",
  },
  {
    id: "Editable.multiline.keys",
    says: "with multiline the field is a textarea, Enter adds a line, and Ctrl+Enter and Cmd+Enter submit",
    about: "prop multiline",
    fixture: unbuilt("Editable", { multiline: true, defaultValue: "Tea", minRows: 3 }),
    assert: (rendered) => {
      for (const held of [{ ctrlKey: true }, { metaKey: true }]) {
        clicked(rendered, preview);
        expect(rendered.at(lines).localName, "the field").toBe("textarea");
        expect(rendered.at(lines).getAttribute("rows"), "minRows").toBe("3");
        expect(keyed(rendered, lines, "Enter"), "Enter is prevented").toBe(false);
        expect(shows(rendered, lines), "after Enter").toBe(true);
        expect(keyed(rendered, lines, "Enter", held), "it is prevented").toBe(true);
        expect(shows(rendered, lines), "after it").toBe(false);
      }
      expect(rendered.at(preview).hasAttribute("data-multiline"), "data-multiline").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Editable.multiline.autosize",
    says: "autosize makes the textarea as high as its text",
    about: "prop autosize",
    fixture: unbuilt("Editable", {
      autosize: true,
      defaultEditing: true,
      defaultValue: "Tea",
      multiline: true,
    }),
    assert: async (rendered) => {
      rendered.update({ style: { "line-height": "30px" } });
      for (const [text, rows] of [
        ["1\n2\n3\n4\n5", 5],
        ["1", 1],
      ] as const) {
        typed(rendered, lines, text);
        await expect.poll(() => rowsShown(rendered), { message: "its text" }).toBe(rows);
      }
    },
    status: "holds",
  },
  rowsHeld("minRows", "with autosize the textarea is at least minRows rows high", "Tea"),
  rowsHeld(
    "maxRows",
    "with autosize the textarea is at most maxRows rows high",
    "1\n2\n3\n4\n5\n6",
  ),
  {
    id: "Editable.field.attributes",
    says: "required, name, disabled and readOnly land on the field, and the names given to it on the field and not on the root",
    about: "prop required",
    fixture: unbuilt("Editable", {
      "aria-label": "Drink",
      "aria-describedby": "hint",
      defaultEditing: true,
      name: "drink",
      required: true,
    }),
    assert: (rendered) => {
      const input = rendered.at(field) as HTMLInputElement;
      expect([input.required, input.name]).toEqual([true, "drink"]);
      rendered.update({ disabled: true, readOnly: true });
      expect([input.disabled, input.readOnly]).toEqual([true, true]);
      const names = (element: HTMLElement) =>
        ["aria-label", "aria-describedby"].map((name) => element.getAttribute(name));
      expect(names(input), "the field").toEqual(["Drink", "hint"]);
      expect(names(rendered.root), "the root").toEqual([null, null]);
    },
    status: "holds",
  },
  {
    id: "Editable.field.max-length",
    says: "maxLength caps what the user can type in the field",
    about: "prop maxLength",
    fixture: unbuilt("Editable", { defaultEditing: true, maxLength: 9 }),
    assert: ({ at }) => {
      expect((at(field) as HTMLInputElement).maxLength).toBe(9);
    },
    status: "holds",
  },
  {
    id: "Editable.field.select-on-focus",
    says: "the field takes the focus with its text selected, and with selectOnFocus={false} with no text selected",
    about: "prop selectOnFocus",
    fixture: unbuilt("Editable", { defaultValue: "Tea" }),
    assert: (rendered) => {
      const selected = () => {
        clicked(rendered, preview);
        const input = rendered.at(field) as HTMLInputElement;
        expect(input.ownerDocument.activeElement, "the focused element").toBe(input);
        const length = Number(input.selectionEnd) - Number(input.selectionStart);
        keyed(rendered, field, "Escape");
        return length;
      };
      expect(selected(), "unless given").toBe(3);
      rendered.update({ selectOnFocus: false });
      expect(selected(), "false").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Editable.placeholder.each",
    says: "placeholder shows in the preview and in the field while the text is empty, one text for both or one for each",
    about: "prop placeholder",
    fixture: unbuilt("Editable", { placeholder: "No name" }),
    assert: (rendered) => {
      const empty = rendered.at(preview);
      expect(empty.textContent, "the preview").toBe("No name");
      expect(empty.hasAttribute("data-empty"), "data-empty").toBe(true);
      const shownInTheField = () => {
        clicked(rendered, preview);
        const { placeholder } = rendered.at(field) as HTMLInputElement;
        keyed(rendered, field, "Escape");
        return placeholder;
      };
      expect(shownInTheField(), "the field").toBe("No name");
      rendered.update({ placeholder: { edit: "Type a name", preview: "Unnamed" } });
      expect(rendered.at(preview).textContent, "the preview's own").toBe("Unnamed");
      expect(shownInTheField(), "the field's own").toBe("Type a name");
      rendered.update({ value: "Tea" });
      expect(rendered.at(preview).textContent, "with a text").toBe("Tea");
      expect(rendered.at(preview).hasAttribute("data-empty"), "data-empty with a text").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Editable.form.hidden-input",
    says: "a form sends the text by name once, from a hidden input while it is not edited and from the field while it is, and nothing while it is disabled",
    about: "prop name",
    fixture: unbuilt("Editable", { defaultValue: "Tea", name: "drink" }),
    assert: (rendered) => {
      const sent = () => {
        const form = rendered.root.ownerDocument.createElement("form");
        const { parentElement } = rendered.root;
        rendered.root.before(form);
        form.append(rendered.root);
        const all = new FormData(form).getAll("drink");
        form.before(rendered.root);
        form.remove();
        expect(rendered.root.parentElement, "back in its place").toBe(parentElement);
        return all;
      };
      expect(sent(), "not edited").toEqual(["Tea"]);
      rendered.update({ disabled: true });
      expect(sent(), "disabled").toEqual([]);
      rendered.update({ disabled: false, submitMode: "none" });
      clicked(rendered, preview);
      typed(rendered, field, "Milk");
      expect(sent(), "edited").toEqual(["Milk"]);
    },
    status: "holds",
  },
  {
    id: "Editable.triggers.modes",
    says: "each trigger shows only while it has something to do, is a button that submits no form, and calls onClick after its action",
    about: "export EditableEditTrigger",
    fixture: custom({ submitMode: "none", ...hears }),
    assert: (rendered) => {
      heardSince();
      const shown = () => [edit, submit, cancel].map((trigger) => shows(rendered, trigger));
      expect(shown(), "not edited").toEqual([true, false, false]);
      expect(rendered.at(edit).getAttribute("type"), "type").toBe("button");
      rendered.update({ onClick: () => heard.push("clicked") }, 3);
      clicked(rendered, edit);
      expect(heardSince(), "the edit").toEqual(["editing true", "clicked"]);
      expect(shown(), "edited").toEqual([false, true, true]);
      typed(rendered, field, "Milk");
      clicked(rendered, submit);
      expect(heardSince(), "the submit").toEqual(["change Milk", "editing false", "commit Milk"]);
      clicked(rendered, edit);
      typed(rendered, field, "Water");
      heardSince();
      clicked(rendered, cancel);
      expect(heardSince(), "the cancel").toEqual(["editing false", "change Milk", "revert Milk"]);
    },
    status: "holds",
  },
  ...(["disabled", "readOnly"] as const).map((prop): Entry => ({
    id: `Editable.triggers.${prop === "disabled" ? "disabled" : "read-only"}`,
    says: `${prop} disables Editable.EditTrigger`,
    about: `prop ${prop}`,
    fixture: custom({}),
    assert: ({ at, update }) => {
      const button = at(edit) as HTMLButtonElement;
      expect(button.disabled, "without it").toBe(false);
      update({ [prop]: true });
      expect(button.disabled, "with it").toBe(true);
    },
    status: "holds",
  })),
  {
    id: "Editable.press.keeps-the-focus",
    says: "while it is edited, a press on the submit or the cancel trigger, or on a place that takes no focus, does not take the focus from the field",
    about: "export EditableSubmitTrigger",
    fixture: custom({ defaultEditing: true }, [fixture("Editable.Control", {}, "Hint")]),
    assert: (rendered) => {
      const kept = (address: Address) => {
        const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
        rendered.at(address).dispatchEvent(event);
        return event.defaultPrevented;
      };
      expect(kept(submit), "submit").toBe(true);
      expect(kept(cancel), "cancel").toBe(true);
      expect(kept(rootOf("Editable.Control")), "a place of no focus").toBe(true);
      expect(kept(field), "the field").toBe(false);
      keyed(rendered, field, "Escape");
      expect(kept(rootOf("Editable.Control")), "not edited").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Editable.focus.final",
    says: "after an edit the preview has the focus, or the element finalFocusRef gives",
    about: "prop finalFocusRef",
    fixture: custom({}),
    assert: (rendered) => {
      const focused = () => {
        clicked(rendered, edit);
        keyed(rendered, field, "Enter");
        return rendered.root.ownerDocument.activeElement;
      };
      expect(focused(), "unless given").toBe(rendered.at(preview));
      rendered.update({ finalFocusRef: () => rendered.at(edit) });
      expect(focused(), "given").toBe(rendered.at(edit));
      rendered.update({ finalFocusRef: () => null });
      expect(focused(), "given nothing").toBe(rendered.at(preview));
    },
    status: "holds",
  },
  {
    id: "Editable.children.layout",
    says: "children take the place of the field and the preview, null gives them back, and children of Editable.Preview take the place of its text",
    about: "export EditablePreview",
    fixture: unbuilt("Editable", { defaultValue: "Tea" }),
    assert: (rendered) => {
      rendered.update({ children: "Soon" });
      expect(rendered.root.textContent, "children").toBe("Soon");
      rendered.update({ children: null });
      expect(rendered.root.textContent, "null").toBe("Tea");
      const { unmount } = rendered.beside(
        unbuilt("Editable", { defaultValue: "Tea", "data-testid": "own" }, [
          fixture("Editable.Preview", {}, "A drink"),
        ]),
      );
      expect(
        rendered.container.ownerDocument.querySelector('[data-testid="own"]')?.textContent,
      ).toBe("A drink");
      unmount();
    },
    status: "holds",
  },
  {
    id: "Editable.controller.given",
    says: "with a controller it shows and drives that one and reads none of the props that createEditable takes, and without it again it goes back to its own",
    about: "prop controller",
    fixture: custom({}),
    assert: (rendered) => {
      const createEditable = exportedFunction(rendered.exports, "createEditable");
      const controller = rendered.inside(() =>
        createEditable({ defaultValue: "Milk", submitMode: "none" }),
      );
      rendered.update({ controller, value: "Water", submitMode: "both" });
      expect(rendered.at(preview).textContent, "its text").toBe("Milk");
      clicked(rendered, preview);
      expect(keyed(rendered, field, "Enter"), "its submitMode").toBe(false);
      keyed(rendered, field, "Escape");
      rendered.update({ controller: undefined, value: undefined });
      expect(rendered.at(preview).textContent, "its own").toBe("Tea");
    },
    status: "holds",
  },
];

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  renderRoot: undefined,
} as const;

const memberReference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const memberStatuses = {
  ...statuses,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const members = {
  EditableArea: { part: "area", props: { children: "Tea" }, edited: false },
  EditablePreview: { part: "preview", props: {}, edited: false },
  EditableInput: { part: "input", props: {}, edited: true },
  EditableTextarea: { part: "input", props: {}, edited: true },
  EditableControl: { part: "control", props: { children: "Tea" }, edited: false },
  EditableEditTrigger: { part: "editTrigger", props: { children: "Edit" }, edited: false },
  EditableSubmitTrigger: { part: "submitTrigger", props: { children: "Save" }, edited: true },
  EditableCancelTrigger: { part: "cancelTrigger", props: { children: "Cancel" }, edited: true },
} as const satisfies Partial<
  Record<ComponentName, { readonly part: string; readonly props: Props; readonly edited: boolean }>
>;

type Member = keyof typeof members;

const memberNames = Object.keys(members) as Member[];

const around = (name: Member, given: Props = {}, root: Props = {}): Fixture =>
  unbuilt("Editable", { "aria-label": "Drink", editing: members[name].edited, ...root }, [
    unbuilt(name, { ...members[name].props, ...given }),
  ]);

type ShortName<Name> = Name extends `Editable${infer Short}` ? Short : never;
const shortName = <Name extends Member>(name: Name) =>
  name.slice("Editable".length) as ShortName<Name>;
const area = (name: Member) =>
  shortName(name)
    .replaceAll(/(?<=[a-z])[A-Z]/g, (letter) => `-${letter}`)
    .toLowerCase();

const whole = memberSuite({
  component: "Editable",
  id: (of) => `Editable.${of}` as ContractId,
  reference,
  fixture: (props) => unbuilt("Editable", props, "Tea"),
  statuses: memberStatuses,
}).filter(({ id }) => id !== "Editable.statics.classes");

const wholeStatics: MemberEntry = {
  id: "Editable.statics.classes",
  says: "Editable: Editable.classes maps every part, the ones of its members too, to their stable classes",
  about: "every part",
  fixture: unbuilt("Editable", {}),
  assert: ({ exports, classOf }) => {
    const parts = new Set(["root", ...memberNames.map((name) => members[name].part)]);
    expect(Reflect.get(Object(exports.Editable), "classes"), "static classes").toEqual(
      Object.fromEntries([...parts].map((part) => [part, classOf({ of: "Editable", part })])),
    );
  },
  status: "holds",
};

const carriedTo = (name: Member): MemberEntry<`export ${Member}`> => {
  const { part } = members[name];
  return {
    id: `Editable.${area(name)}-carried.styles-api` as ContractId,
    says: `Editable: classes and styles reach its Editable.${shortName(name)} as ${part}, and unstyled takes the look off`,
    about: `export ${name}`,
    fixture: around(
      name,
      {},
      { classes: { [part]: "given" }, styles: { [part]: { opacity: "0.3" } } },
    ),
    assert: ({ at, update, parts, all }) => {
      const member = at({ of: name, part: "root" });
      expect(member.classList.contains("given"), "classes").toBe(true);
      expect(getComputedStyle(member).opacity, "styles").toBe("0.3");
      update({ unstyled: true });
      const looked = parts(name)
        .flatMap((each) => all({ of: name, part: each }))
        .flatMap((element) => [...element.classList])
        .filter((each) => !each.startsWith("osechi") && each !== "given");
      expect(looked, "unstyled").toEqual([]);
    },
    status: "holds",
  };
};

const memberSuites = memberNames.flatMap((name): Entry[] => [
  ...memberSuite({
    component: name,
    id: (of) => `Editable.${area(name)}-${of}` as ContractId,
    reference: memberReference,
    fixture: (props) => around(name, props),
    statuses: memberStatuses,
  }).map((entry) => onMember(name, [name], entry)),
  carriedTo(name),
  {
    ...outsideItsRoot(
      name,
      `Editable.${shortName(name)}`,
      "Editable",
      `Editable.${area(name)}-context.outside` as ContractId,
    ),
    about: `export Editable.${shortName(name)}`,
  },
]);

export const editableSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...whole, wholeStatics, ...memberSuites],
};
