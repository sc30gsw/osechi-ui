import { expect, vi } from "vite-plus/test";
import { givesBackItsEntry, fixture, unbuilt } from "#/spec/fixtures.ts";
import {
  type Fixture,
  type FunctionEntry,
  type FunctionSpec,
  type Props,
  type Reference,
  stillLoading,
} from "#/spec/format.ts";

const reference = {
  props: [
    "accept",
    "capture",
    "children",
    "disabled",
    "form",
    "inputProps",
    "multiple",
    "name",
    "onChange",
    "ref",
    "resetRef",
  ],
  parts: [],
  variables: [],
  exports: ["FileButton"],
  factory: false,
} as const satisfies Reference;

function uploadControl({ onClick, ...others }: { onClick: () => void }): HTMLButtonElement {
  const control = document.createElement("button");
  control.textContent = "Upload";
  for (const [name, value] of Object.entries(others)) control.setAttribute(name, String(value));
  control.addEventListener("click", onClick);
  return control;
}

const fileButton = (props: Props = {}): Fixture =>
  unbuilt("FileButton", { onChange: () => undefined, children: uploadControl, ...props });

const boxed = (props: Props = {}): Fixture => fixture("Box", {}, [fileButton(props)]);

function partsIn(host: Element): { input: HTMLInputElement; control: HTMLButtonElement } {
  const input = host.querySelector("input");
  const control = host.querySelector("button");
  if (input === null || control === null) throw new Error("A FileButton drew no input or control.");
  return { input, control };
}

const menu = () => new File(["a"], "menu.png", { type: "image/png" });
const receipt = () => new File(["b"], "receipt.png", { type: "image/png" });

function pick(input: HTMLInputElement, files: readonly File[]): void {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function opensOf(input: HTMLInputElement, press: () => void): number {
  const click = vi.spyOn(input, "click").mockImplementation(() => undefined);
  try {
    press();
    return click.mock.calls.length;
  } finally {
    click.mockRestore();
  }
}

const picked: unknown[] = [];

const onTheInput = (
  prop: "accept" | "capture" | "form" | "name",
  value: string,
): FunctionEntry<typeof reference> => ({
  id: `FileButton.${prop}.on-the-input`,
  says: `${prop} is the ${prop} attribute of the input, and the input has none without it`,
  about: `prop ${prop}`,
  fixture: boxed({ [prop]: value }),
  assert: ({ root, update }) => {
    const { input } = partsIn(root);
    expect(input.getAttribute(prop)).toBe(value);
    update({ [prop]: undefined }, 1);
    expect(input.hasAttribute(prop), "with none").toBe(false);
  },
  status: "holds",
});

export const fileButtonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "FileButton.statics.extend-with-props",
      says: "FileButton.extend gives back the entry it is given, and FileButton.withProps gives a FileButton whose unset accept is the one it fixes, the caller's winning",
      about: "export FileButton",
      fixture: fixture("Box", {}),
      assert: ({ beside, container, exports }) => {
        givesBackItsEntry(exports, "FileButton");
        const withProps = { accept: "image/png" };
        beside({ ...fileButton(), withProps });
        beside({ ...fileButton({ accept: "text/csv" }), withProps });
        const inputs = [...container.querySelectorAll("input")];
        expect(inputs.map(({ accept }) => accept)).toEqual(["image/png", "text/csv"]);
      },
      status: "holds",
    },
    {
      id: "FileButton.theme.defaults",
      says: "a theme's defaultProps of FileButton fill the accept a FileButton is given none of, and its own wins",
      about: "prop accept",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const components = { FileButton: { defaultProps: { accept: "image/png" } } };
        const provider = { props: { theme: { components } } };
        beside({ ...fileButton(), provider });
        beside({ ...fileButton({ accept: "text/csv" }), provider });
        const inputs = [...container.querySelectorAll("input")];
        expect(inputs.map(({ accept }) => accept)).toEqual(["image/png", "text/csv"]);
      },
      status: "holds",
    },
    {
      id: "FileButton.child.beside-the-input",
      says: "a FileButton renders a file input that is not displayed, then what its child function returns, and hands that function every prop it does not read",
      about: "prop children",
      fixture: boxed({ "data-place": "menu", accept: "image/png" }),
      assert: ({ root }) => {
        const { input, control } = partsIn(root);
        expect([...root.children], "the elements").toEqual([input, control]);
        expect(input.type).toBe("file");
        expect(getComputedStyle(input).display, "display").toBe("none");
        expect(control.outerHTML).toBe('<button data-place="menu">Upload</button>');
      },
      status: "holds",
    },
    {
      id: "FileButton.child.follows",
      says: "a FileButton given another child function renders what that one returns, and keeps its input",
      about: "prop children",
      fixture: boxed({ children: () => "First" }),
      assert: ({ root, update }) => {
        const input = root.querySelector("input");
        expect(root.textContent, "before").toBe("First");
        update({ children: () => "Second" }, 1);
        expect(root.textContent, "after").toBe("Second");
        expect(root.querySelector("input"), "the input").toBe(input);
      },
      status: "holds",
    },
    {
      id: "FileButton.disabled.opens-nothing",
      says: "onClick opens the dialog, unless disabled is true",
      about: "prop disabled",
      fixture: boxed(),
      assert: ({ root, update }) => {
        const { input, control } = partsIn(root);
        const press = () => control.click();
        expect(opensOf(input, press), "at first").toBe(1);
        update({ disabled: true }, 1);
        expect(opensOf(input, press), "disabled").toBe(0);
        update({ disabled: false }, 1);
        expect(opensOf(input, press), "enabled again").toBe(1);
      },
      status: "holds",
    },
    {
      id: "FileButton.disabled.loading",
      says: "a disabled that is still loading counts as false when the control is pressed",
      about: "prop disabled",
      fixture: boxed({ disabled: stillLoading }),
      assert: ({ root }) => {
        const { input, control } = partsIn(root);
        expect(opensOf(input, () => control.click())).toBe(1);
      },
      status: "holds",
    },
    {
      id: "FileButton.on-change.one",
      says: "onChange is called with the file picked, and with null when the pick was emptied",
      about: "prop onChange",
      fixture: boxed({ onChange: (file: unknown) => picked.push(file) }),
      assert: ({ root }) => {
        picked.length = 0;
        const { input } = partsIn(root);
        const file = menu();
        pick(input, [file]);
        pick(input, []);
        expect(picked).toEqual([file, null]);
      },
      status: "holds",
    },
    {
      id: "FileButton.multiple.array",
      says: "with multiple the input takes more than one file, and onChange is called with an array of them, empty when the pick was emptied",
      about: "prop multiple",
      fixture: boxed({ multiple: true, onChange: (files: unknown) => picked.push(files) }),
      assert: ({ root }) => {
        picked.length = 0;
        const { input } = partsIn(root);
        expect(input.multiple).toBe(true);
        const files = [menu(), receipt()];
        pick(input, files);
        pick(input, []);
        expect(picked).toEqual([files, []]);
        expect(picked.every(Array.isArray), "arrays").toBe(true);
      },
      status: "holds",
    },
    {
      id: "FileButton.reset-ref.same-file",
      says: "the function resetRef receives empties the input and calls no onChange",
      about: "prop resetRef",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        picked.length = 0;
        let reset: (() => void) | undefined;
        beside(
          fileButton({
            onChange: (file: unknown) => picked.push(file),
            resetRef: (given: () => void) => {
              reset = given;
            },
          }),
        );
        const { input } = partsIn(container);
        pick(input, [menu()]);
        expect(input.files).toHaveLength(1);
        reset?.();
        expect(input.files, "after a reset").toHaveLength(0);
        expect(input.value).toBe("");
        expect(picked, "calls of onChange").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "FileButton.child.one-click",
      says: "a press of the control reaches the onClick of an element around the FileButton once, and the click that opens the dialog does not",
      about: "prop children",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const pressed: unknown[] = [];
        const onClick = (event: Event) => {
          pressed.push(event.target);
          event.preventDefault();
        };
        beside(fixture("Box", { onClick }, [fileButton()]));
        const { control } = partsIn(container);
        control.click();
        expect(pressed).toEqual([control]);
      },
      status: "holds",
    },
    {
      id: "FileButton.lifecycle.after-dispose",
      says: "onClick called after the FileButton left opens nothing, and a pick in a dialog still open then calls no onChange, also when a prop came from the accessor of the <Show> that removed it",
      about: "prop onChange",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        picked.length = 0;
        const { update } = beside({
          ...fileButton({ multiple: true, onChange: (files: unknown) => picked.push(files) }),
          givenThroughShow: "multiple",
        });
        const { input, control } = partsIn(container);
        update({ multiple: undefined });
        expect(container.contains(control), "still on the page").toBe(false);
        expect(opensOf(input, () => control.click())).toBe(0);
        pick(input, [menu()]);
        expect(picked).toEqual([]);
      },
      status: "holds",
    },
    onTheInput("accept", "image/png,image/jpeg"),
    onTheInput("name", "photo"),
    onTheInput("form", "order"),
    onTheInput("capture", "environment"),
    {
      id: "FileButton.input-props.win",
      says: "inputProps land on the input over the props FileButton gives it, while a ref among them is called once beside ref and keeps the control opening the dialog",
      about: "prop inputProps",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const own: unknown[] = [];
        const given: unknown[] = [];
        beside(
          fileButton({
            accept: "image/png",
            ref: (element: unknown) => own.push(element),
            inputProps: {
              accept: "text/csv",
              "aria-label": "Photo",
              ref: (element: unknown) => given.push(element),
            },
          }),
        );
        const { input, control } = partsIn(container);
        expect(input.accept).toBe("text/csv");
        expect(input.getAttribute("aria-label")).toBe("Photo");
        expect([own, given], "each ref, once").toEqual([[input], [input]]);
        expect(opensOf(input, () => control.click())).toBe(1);
      },
      status: "holds",
    },
    {
      id: "FileButton.ref.input",
      says: "ref receives the file input",
      about: "prop ref",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        let referred: unknown;
        beside(
          fileButton({
            ref: (element: unknown) => {
              referred = element;
            },
          }),
        );
        expect(referred).toBe(container.querySelector("input"));
      },
      status: "holds",
    },
  ],
};
