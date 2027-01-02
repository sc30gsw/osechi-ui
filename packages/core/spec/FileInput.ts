import { expect, vi } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { inTheNextTask } from "#/spec/inline-control-readings.ts";
import { fieldStatuses, successStylesApi } from "#/spec/input-members.ts";
import { type IdOf, memberSuite } from "#/spec/system-props.ts";

const reference = {
  props: [
    "accept",
    "capture",
    "clearButtonProps",
    "clearSectionMode",
    "clearable",
    "component",
    "defaultValue",
    "disabled",
    "fileInputProps",
    "form",
    "label",
    "multiple",
    "name",
    "onChange",
    "placeholder",
    "readOnly",
    "renderRoot",
    "resetRef",
    "rightSection",
    "value",
    "valueComponent",
    "withAria",
  ],
  parts: ["placeholder"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Field = Pick<Rendered, "at" | "all" | "container">;

const id: IdOf = (area) => `FileInput.${area}`;

const fileInput = (props: Props = {}) =>
  unbuilt("FileInput", { "aria-label": "Receipt", placeholder: "Pick a file", ...props });

const tea = new File(["a"], "tea.png", { type: "image/png" });
const rice = new File(["b"], "rice.png", { type: "image/png" });

const buttonOf = ({ at }: Field) => at({ part: "input" }) as HTMLButtonElement;

const hiddenOf = ({ container }: Field) =>
  container.querySelector('input[type="file"]') as HTMLInputElement;

const shownIn = (field: Field) => buttonOf(field).textContent;

const heldBy = (field: Field) => [...(hiddenOf(field).files ?? [])].map(({ name }) => name);

const clearIn = ({ all }: Field) =>
  all({ of: "InputClearButton", part: "root" })[0] as HTMLButtonElement | undefined;

async function pick(field: Field, files: readonly File[]): Promise<void> {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  hiddenOf(field).files = transfer.files;
  hiddenOf(field).dispatchEvent(new Event("change", { bubbles: true }));
  await inTheNextTask();
}

const namesOf = (value: unknown) =>
  value === null ? null : [value].flat().map((file) => (file as File).name);

const heard: unknown[] = [];
const hear = (value: unknown) => heard.push(namesOf(value));

const parts = [
  "root",
  "label",
  "required",
  "description",
  "wrapper",
  "input",
  "section",
  "bottomSection",
  "error",
  "placeholder",
] as const;

const suite = memberSuite({
  component: "FileInput",
  id,
  control: "button",
  reference: { props: [], parts, variables: [], exports: [], polymorphic: false },
  fixture: (props) =>
    unbuilt("FileInput", {
      label: "Receipt",
      placeholder: "Pick a file",
      description: "Helps",
      error: "Wrong",
      required: true,
      leftSection: "L",
      bottomSection: "B",
      ...props,
    }),
  statuses: fieldStatuses,
}).filter((entry) => entry.id !== id("statics.classes"));

const valueEntries: readonly Entry[] = [
  {
    id: id("value.picked"),
    says: "a pick shows the file's name in place of the placeholder and calls onChange with the file, and the next pick takes its place",
    about: "prop onChange",
    fixture: fileInput({ onChange: hear }),
    assert: async (field) => {
      heard.length = 0;
      expect(shownIn(field), "at the start").toBe("Pick a file");
      await pick(field, [tea]);
      expect(shownIn(field), "after a pick").toBe("tea.png");
      await pick(field, [rice]);
      expect(shownIn(field), "after another").toBe("rice.png");
      expect(heard, "the calls").toEqual([["tea.png"], ["rice.png"]]);
    },
    status: "holds",
  },
  {
    id: id("value.multiple"),
    says: "with multiple, onChange is called with an array and the names are split by commas",
    about: "prop multiple",
    fixture: fileInput({ multiple: true, onChange: hear }),
    assert: async (field) => {
      heard.length = 0;
      expect(hiddenOf(field).multiple, "the dialog").toBe(true);
      await pick(field, [tea, rice]);
      expect(shownIn(field), "the names").toBe("tea.png, rice.png");
      await pick(field, []);
      expect(shownIn(field), "emptied").toBe("Pick a file");
      expect(heard, "the calls").toEqual([["tea.png", "rice.png"], []]);
    },
    status: "holds",
  },
  {
    id: id("value.default"),
    says: "defaultValue is shown at the start, a form sends it, and a pick takes its place",
    about: "prop defaultValue",
    fixture: fileInput({ defaultValue: tea }),
    assert: async (field) => {
      expect([shownIn(field), heldBy(field)], "at the start").toEqual(["tea.png", ["tea.png"]]);
      await pick(field, [rice]);
      expect([shownIn(field), heldBy(field)], "a pick").toEqual(["rice.png", ["rice.png"]]);
    },
    status: "holds",
  },
  {
    id: id("value.held"),
    says: "value holds what is shown and sent: a pick the app does not take leaves both as they were",
    about: "prop value",
    fixture: fileInput({ value: tea, onChange: hear }),
    assert: async (field) => {
      heard.length = 0;
      await pick(field, [rice]);
      await inTheNextTask();
      expect(heard, "the call").toEqual([["rice.png"]]);
      expect([shownIn(field), heldBy(field)], "refused").toEqual(["tea.png", ["tea.png"]]);
      field.update({ value: rice });
      expect([shownIn(field), heldBy(field)], "taken").toEqual(["rice.png", ["rice.png"]]);
      field.update({ value: null });
      expect([shownIn(field), heldBy(field)], "emptied").toEqual(["Pick a file", []]);
    },
    status: "holds",
  },
  {
    id: id("value.component"),
    says: "valueComponent draws the files, and is not drawn while there is none",
    about: "prop valueComponent",
    fixture: fileInput({
      valueComponent: (props: { readonly value: File | null }) => () =>
        `File: ${props.value?.name}`,
    }),
    assert: async (field) => {
      expect(shownIn(field), "with none").toBe("Pick a file");
      await pick(field, [tea]);
      expect(shownIn(field), "with one").toBe("File: tea.png");
    },
    status: "holds",
  },
];

let emptyIt = () => {};

const dialogEntries: readonly Entry[] = [
  {
    id: id("dialog.opens"),
    says: "a press on the field opens the file dialog after onClick, but not when onClick prevents it, while the field is readOnly, which keeps the focus, or while it is disabled",
    about: "prop readOnly",
    fixture: fileInput(),
    assert: (field) => {
      const click = vi.spyOn(hiddenOf(field), "click").mockImplementation(() => undefined);
      try {
        const opens = () => {
          click.mockClear();
          buttonOf(field).click();
          return click.mock.calls.length;
        };
        expect(opens(), "at first").toBe(1);
        field.update({ onClick: (event: Event) => event.preventDefault() });
        expect(opens(), "prevented").toBe(0);
        field.update({ onClick: undefined, readOnly: true });
        expect([opens(), buttonOf(field).disabled], "readOnly").toEqual([0, false]);
        field.update({ readOnly: false, disabled: true });
        expect(opens(), "disabled").toBe(0);
      } finally {
        click.mockRestore();
      }
    },
    status: "holds",
  },
  {
    id: id("dialog.disabled"),
    says: "a disabled field sends no file",
    about: "prop disabled",
    fixture: fileInput({ disabled: true }),
    assert: (field) => {
      const disabled = () => [buttonOf(field).disabled, hiddenOf(field).disabled];
      expect(disabled(), "disabled").toEqual([true, true]);
      field.update({ disabled: false });
      expect(disabled(), "enabled").toEqual([false, false]);
    },
    status: "holds",
  },
  ...(["accept", "capture", "form", "name"] as const).map((prop): Entry => ({
    id: id(`dialog.${prop}`),
    says: `${prop} is the ${prop} attribute of the hidden file input and not of the button`,
    about: `prop ${prop}`,
    fixture: fileInput({ [prop]: "user" }),
    assert: (field) => {
      const read = () =>
        [hiddenOf(field), buttonOf(field)].map((element) => element.getAttribute(prop));
      expect(read(), "given").toEqual(["user", null]);
      field.update({ [prop]: undefined });
      expect(read(), "without it").toEqual([null, null]);
    },
    status: "holds",
  })),
  {
    id: id("dialog.input-props"),
    says: "fileInputProps are the attributes of the hidden file input, over the field's own",
    about: "prop fileInputProps",
    fixture: fileInput({ accept: "image/*", fileInputProps: { title: "Hidden", accept: ".csv" } }),
    assert: (field) => {
      expect([hiddenOf(field).title, hiddenOf(field).accept]).toEqual(["Hidden", ".csv"]);
    },
    status: "holds",
  },
  {
    id: id("dialog.reset-ref"),
    says: "resetRef receives a function that empties the hidden file input",
    about: "prop resetRef",
    fixture: fileInput({ resetRef: (reset: () => void) => (emptyIt = reset) }),
    assert: async (field) => {
      await pick(field, [tea]);
      emptyIt();
      expect(heldBy(field)).toEqual([]);
    },
    status: "holds",
  },
];

const clearEntries: readonly Entry[] = [
  {
    id: id("clear.press"),
    says: "with clearable, a button with a name shows while there is a file: a press empties the field, calls onChange and gives the field the focus",
    about: "prop clearable",
    fixture: fileInput({ defaultValue: tea, onChange: hear }),
    assert: async (field) => {
      heard.length = 0;
      expect(clearIn(field), "not asked for").toBeUndefined();
      field.update({ clearable: true });
      expect(clearIn(field)?.getAttribute("aria-label"), "its name").toBe("Clear");
      clearIn(field)?.click();
      await inTheNextTask();
      expect([shownIn(field), heldBy(field), heard], "cleared").toEqual([
        "Pick a file",
        [],
        [null],
      ]);
      expect(clearIn(field), "gone").toBeUndefined();
      expect(document.activeElement, "the focus").toBe(buttonOf(field));
      field.update({ multiple: true });
      await pick(field, [tea, rice]);
      clearIn(field)?.click();
      expect(heard.at(-1), "with multiple").toEqual([]);
    },
    status: "holds",
  },
  {
    id: id("clear.locked"),
    says: "a readOnly or disabled field shows no clear button",
    about: "prop readOnly",
    fixture: fileInput({ defaultValue: tea, clearable: true, readOnly: true }),
    assert: (field) => {
      expect(clearIn(field), "readOnly").toBeUndefined();
      field.update({ readOnly: false, disabled: true });
      expect(clearIn(field), "disabled").toBeUndefined();
      field.update({ disabled: false });
      expect(clearIn(field), "neither").toBeDefined();
    },
    status: "holds",
  },
  {
    id: id("clear.props"),
    says: "clearButtonProps name the clear button, and an onClick there that prevents the default keeps the files",
    about: "prop clearButtonProps",
    fixture: fileInput({
      defaultValue: tea,
      clearable: true,
      clearButtonProps: {
        "aria-label": "Remove the receipt",
        onClick: (event: Event) => event.preventDefault(),
      },
    }),
    assert: (field) => {
      expect(clearIn(field)?.getAttribute("aria-label")).toBe("Remove the receipt");
      clearIn(field)?.click();
      expect(shownIn(field), "kept").toBe("tea.png");
    },
    status: "holds",
  },
  {
    id: id("clear.modes"),
    says: "clearSectionMode shows the clear button and rightSection side by side in room for two, or one of them",
    about: "prop clearSectionMode",
    fixture: fileInput({ defaultValue: tea, clearable: true, rightSection: "R" }),
    assert: (field) => {
      const read = () => {
        const [section] = field.all({ part: "section" });
        return [section?.textContent, clearIn(field) !== undefined, section?.offsetWidth];
      };
      expect(read(), "both").toEqual(["R", true, 80]);
      field.update({ clearSectionMode: "clear" });
      expect(read(), "clear").toEqual(["", true, 40]);
      field.update({ clearSectionMode: "rightSection" });
      expect(read(), "rightSection").toEqual(["R", false, 40]);
    },
    status: "holds",
  },
  {
    id: id("icon.place"),
    says: "a paper clip that no screen reader reads stands at the end of the field, and the clear button, a rightSection, null or readOnly takes its place",
    about: "prop rightSection",
    fixture: fileInput({ clearable: true }),
    assert: (field) => {
      const read = () =>
        field
          .all({ part: "section" })
          .map((section) => [
            section.textContent,
            section.querySelector("[data-file-input-icon]")?.getAttribute("aria-hidden"),
            clearIn(field) !== undefined,
          ]);
      const clip = [["", "true", false]];
      expect(read(), "empty").toEqual(clip);
      field.update({ value: tea });
      expect(read(), "filled").toEqual([["", undefined, true]]);
      field.update({ clearable: false });
      expect(read(), "not clearable").toEqual(clip);
      field.update({ rightSection: "R" });
      expect(read(), "given").toEqual([["R", undefined, false]]);
      field.update({ rightSection: null });
      expect(read(), "null").toEqual([]);
      field.update({ rightSection: undefined, readOnly: true });
      expect(read(), "readOnly").toEqual([]);
    },
    status: "holds",
  },
  {
    id: id("clear.right-section"),
    says: "rightSection stands alone while there is nothing to clear, and a mode of clear leaves it out",
    about: "prop rightSection",
    fixture: fileInput({ clearable: true, rightSection: "R" }),
    assert: (field) => {
      const read = () => field.all({ part: "section" }).map((section) => section.textContent);
      expect(read(), "both").toEqual(["R"]);
      field.update({ clearSectionMode: "clear" });
      expect(read(), "clear").toEqual([]);
    },
    status: "holds",
  },
];

const buttonEntries: readonly Entry[] = [
  {
    id: id("button.named"),
    says: "the field is a button named by its label, or its aria-label, and by what it shows, and withAria={false} leaves the label alone to name it",
    about: "prop withAria",
    fixture: unbuilt("FileInput", { label: "Receipt", placeholder: "Pick a file" }),
    assert: (field) => {
      const button = buttonOf(field);
      expect([button.localName, button.type, button.labels[0]?.textContent]).toEqual([
        "button",
        "button",
        "Receipt",
      ]);
      const names = () =>
        (button.getAttribute("aria-labelledby") ?? "")
          .split(" ")
          .map((each) => document.getElementById(each));
      const [label, value] = names();
      expect(label, "the label").toBe(field.at({ part: "label" }));
      expect(value?.textContent, "what it shows").toBe("Pick a file");
      field.update({ label: undefined, "aria-label": "Receipt" });
      expect(names(), "with an aria-label").toEqual([button, value]);
      field.update({ withAria: false });
      expect(button.hasAttribute("aria-labelledby"), "without").toBe(false);
    },
    status: "holds",
  },
  {
    id: id("button.component"),
    says: "component draws the field as another element, which still opens the dialog",
    about: "prop component",
    fixture: fileInput({ component: "a", href: "#files" }),
    assert: (field) => {
      const click = vi.spyOn(hiddenOf(field), "click").mockImplementation(() => undefined);
      try {
        expect(buttonOf(field).localName).toBe("a");
        buttonOf(field).click();
        expect(click).toHaveBeenCalledTimes(1);
      } finally {
        click.mockRestore();
      }
    },
    status: "holds",
  },
  {
    id: id("button.render-root"),
    says: "renderRoot draws the field from its props, over component, and a press on it still opens the dialog",
    about: "prop renderRoot",
    fixture: fileInput({
      component: "a",
      renderRoot: (given: { readonly onClick: (event: MouseEvent) => void }) => {
        const button = document.createElement("button");
        button.textContent = "Own";
        button.addEventListener("click", given.onClick);
        return button;
      },
    }),
    assert: (field) => {
      const click = vi.spyOn(hiddenOf(field), "click").mockImplementation(() => undefined);
      try {
        const own = field.container.querySelector("button");
        expect(own?.textContent).toBe("Own");
        own?.click();
        expect(click).toHaveBeenCalledTimes(1);
      } finally {
        click.mockRestore();
      }
    },
    status: "holds",
  },
  {
    id: id("button.label"),
    says: "a press on the label opens the dialog",
    about: "prop label",
    fixture: unbuilt("FileInput", { label: "Receipt" }),
    assert: (field) => {
      const click = vi.spyOn(hiddenOf(field), "click").mockImplementation(() => undefined);
      try {
        field.at({ part: "label" }).click();
        expect(click).toHaveBeenCalledTimes(1);
      } finally {
        click.mockRestore();
      }
    },
    status: "holds",
  },
  {
    id: id("placeholder.shown"),
    says: "placeholder shows while there is no file, in a part of its own",
    about: "prop placeholder",
    fixture: fileInput(),
    assert: (field) => {
      const texts = () => field.all({ part: "placeholder" }).map((each) => each.textContent);
      expect(texts(), "with none").toEqual(["Pick a file"]);
      field.update({ value: tea });
      expect(texts(), "with a file").toEqual([]);
    },
    status: "holds",
  },
  {
    id: id("button.long-name"),
    says: "a name longer than the field is cut with an ellipsis, and the field keeps its height",
    about: "prop value",
    fixture: fileInput({
      value: new File([], `${"long-".repeat(40)}.png`),
      style: { width: "200px" },
    }),
    assert: (field) => {
      const name = buttonOf(field).querySelector("span span") as HTMLElement;
      expect(computed(name, "text-overflow")).toBe("ellipsis");
      expect(name.scrollWidth, "cut").toBeGreaterThan(name.clientWidth);
      expect(buttonOf(field).offsetHeight, "the height").toBe(40);
    },
    status: "holds",
  },
];

export const fileInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...suite,
    ...valueEntries,
    ...dialogEntries,
    ...clearEntries,
    ...buttonEntries,
    {
      ...successStylesApi((props) => unbuilt("FileInput", { label: "Receipt", ...props })),
      id: id("success.styles-api"),
    },
    {
      id: id("statics.classes"),
      says: "FileInput.classes maps each part to its stable class, placeholder and success among them",
      about: "part placeholder",
      fixture: fileInput(),
      assert: ({ exports, classOf }) => {
        expect(Reflect.get(Object(exports["FileInput"]), "classes"), "static classes").toEqual(
          Object.fromEntries([...parts, "success"].map((part) => [part, classOf({ part })])),
        );
      },
      status: "holds",
    },
  ],
};
