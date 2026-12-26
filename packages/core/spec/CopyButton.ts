import { expect, vi } from "vite-plus/test";
import { fixture, givesBackItsEntry, unbuilt } from "#/spec/fixtures.ts";
import {
  copyControl,
  copyInEffect,
  type Fixture,
  type FunctionSpec,
  type PropsOf,
  type Reference,
  stillLoading,
} from "#/spec/format.ts";

const reference = {
  props: ["children", "timeout", "value"],
  parts: [],
  variables: [],
  exports: ["CopyButton"],
  factory: false,
} as const satisfies Reference;

const link = "https://example.com/menu";

const copyButton = (props: Partial<PropsOf<"CopyButton">> = {}): Fixture =>
  fixture("CopyButton", { value: link, ...props }, copyControl);

type Desk = {
  readonly written: () => readonly string[];
  readonly pass: (ms: number) => Promise<unknown>;
  readonly press: (control: HTMLElement) => Promise<unknown>;
};

async function withClipboard(
  use: (desk: Desk) => Promise<void>,
  answer: () => Promise<void> = () => Promise.resolve(),
): Promise<void> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const writeText = vi.spyOn(navigator.clipboard, "writeText").mockImplementation(answer);
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  try {
    await use({
      written: () => writeText.mock.calls.map(([text]) => text),
      pass,
      press: (control) => {
        control.click();
        return pass(0);
      },
    });
  } finally {
    vi.useRealTimers();
    writeText.mockRestore();
  }
}

async function errorsRaisedBy(run: () => Promise<unknown>): Promise<string[]> {
  const raised: string[] = [];
  const hear = (event: ErrorEvent) => {
    event.preventDefault();
    raised.push(event.message);
  };
  window.addEventListener("error", hear);
  try {
    await run();
  } finally {
    window.removeEventListener("error", hear);
  }
  return raised;
}

const staysCopiedFor = (control: HTMLElement, ms: number) =>
  withClipboard(async ({ pass, press }) => {
    await press(control);
    await pass(ms - 1);
    expect(control.textContent, `${ms - 1} ms after the copy`).toBe("Copied");
    await pass(1);
    expect(control.textContent, `${ms} ms after the copy`).toBe("Copy");
  });

export const copyButtonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "CopyButton.statics.extend-with-props",
      says: "CopyButton.extend gives back the entry it is given, and CopyButton.withProps gives a CopyButton whose unset timeout is the one it fixes, the caller's winning",
      about: "export CopyButton",
      fixture: fixture("Box", {}),
      assert: async ({ beside, container, exports }) => {
        givesBackItsEntry(exports, "CopyButton");
        const withProps = { timeout: 300 };
        beside({ ...copyButton(), withProps });
        beside({ ...copyButton({ timeout: 700 }), withProps });
        const [fixed, own] = container.querySelectorAll("button");
        await staysCopiedFor(fixed, 300);
        await staysCopiedFor(own, 700);
      },
      status: "holds",
      decision: "Q505",
    },
    {
      id: "CopyButton.theme.defaults",
      says: "a theme's defaultProps of CopyButton fill the timeout a CopyButton is given none of, and its own wins",
      about: "prop timeout",
      fixture: fixture("Box", {}),
      assert: async ({ beside, container }) => {
        const components = { CopyButton: { defaultProps: { timeout: 300 } } };
        const provider = { props: { theme: { components } } };
        beside({ ...copyButton(), provider });
        beside({ ...copyButton({ timeout: 700 }), provider });
        const [themed, own] = container.querySelectorAll("button");
        await staysCopiedFor(themed, 300);
        await staysCopiedFor(own, 700);
      },
      status: "holds",
    },
    {
      id: "CopyButton.child.no-own-element",
      says: "a CopyButton renders what its child function returns, with no element of its own",
      about: "prop children",
      fixture: fixture("Box", {}, [copyButton()]),
      assert: ({ root }) => {
        expect(root.innerHTML).toBe("<button>Copy</button>");
      },
      status: "holds",
    },
    {
      id: "CopyButton.child.copied",
      says: "the copied a CopyButton hands its child is true once the text is written, and the control stays the same element with focus",
      about: "prop children",
      fixture: copyButton(),
      assert: ({ root, container }) =>
        withClipboard(async ({ press }) => {
          expect(root.textContent, "before a press").toBe("Copy");
          root.focus();
          await press(root);
          expect(root.textContent, "after a press").toBe("Copied");
          expect(container.contains(root), "the same control").toBe(true);
          expect(document.activeElement, "focus").toBe(root);
        }),
      status: "holds",
    },
    {
      id: "CopyButton.child.refused",
      says: "copied stays false when the browser refuses the copy, and nothing throws",
      about: "prop children",
      fixture: copyButton(),
      assert: ({ root }) =>
        withClipboard(
          async ({ press, written }) => {
            await press(root);
            expect(written(), "asked for").toEqual([link]);
            expect(root.textContent).toBe("Copy");
          },
          () => Promise.reject(new Error("denied")),
        ),
      status: "holds",
    },
    {
      id: "CopyButton.child.other-props",
      says: "a CopyButton hands every other prop to its child function beside copied and copy, and none of its own",
      about: "prop children",
      fixture: unbuilt(
        "CopyButton",
        { value: link, timeout: 300, "data-place": "menu" },
        copyControl,
      ),
      assert: ({ root }) => {
        expect(root.outerHTML).toBe('<button data-place="menu">Copy</button>');
      },
      status: "holds",
    },
    {
      id: "CopyButton.child.follows",
      says: "a CopyButton given another child function renders what that one returns",
      about: "prop children",
      fixture: fixture("Box", {}, [
        unbuilt("CopyButton", { value: link, children: () => "First" }),
      ]),
      assert: ({ root, update }) => {
        expect(root.textContent, "before").toBe("First");
        update({ children: () => "Second" }, 1);
        expect(root.textContent, "after").toBe("Second");
      },
      status: "holds",
    },
    {
      id: "CopyButton.value.written",
      says: "copy writes the value the CopyButton has when it is called",
      about: "prop value",
      fixture: copyButton(),
      assert: ({ root, update }) =>
        withClipboard(async ({ press, written }) => {
          await press(root);
          update({ value: "Another text" });
          await press(root);
          expect(written()).toEqual([link, "Another text"]);
        }),
      status: "holds",
    },
    {
      id: "CopyButton.value.loading",
      says: "copy writes nothing and raises nothing while the value is still loading, and writes it once it is there",
      about: "prop value",
      fixture: unbuilt("CopyButton", { value: stillLoading }, copyControl),
      assert: ({ root, update }) =>
        withClipboard(async ({ press, written }) => {
          expect(await errorsRaisedBy(() => press(root)), "errors").toEqual([]);
          expect(written(), "while it loads").toEqual([]);
          expect(root.textContent).toBe("Copy");
          update({ value: link });
          await press(root);
          expect(written(), "once it is there").toEqual([link]);
        }),
      status: "holds",
    },
    {
      id: "CopyButton.value.in-an-effect",
      says: "copy writes the value also when an effect calls it, with no Solid diagnostic",
      about: "prop value",
      fixture: fixture("Box", {}),
      assert: ({ beside }) =>
        withClipboard(async ({ pass, written }) => {
          beside(fixture("CopyButton", { value: link }, copyInEffect));
          await pass(0);
          expect(written()).toEqual([link]);
        }),
      status: "holds",
    },
    {
      id: "CopyButton.lifecycle.after-dispose",
      says: "copy called after the CopyButton left writes nothing and raises nothing, also when its value came from the accessor of the <Show> that removed it",
      about: "prop value",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) =>
        withClipboard(async ({ press, written }) => {
          const { update } = beside({ ...copyButton(), givenThroughShow: "value" });
          const [control] = container.querySelectorAll("button");
          await press(control);
          update({ value: undefined });
          expect(container.contains(control), "still on the page").toBe(false);
          expect(await errorsRaisedBy(() => press(control)), "errors").toEqual([]);
          expect(written()).toEqual([link]);
        }),
      status: "holds",
      decision: "Q474",
    },
    {
      id: "CopyButton.timeout.default",
      says: "copied is false again 1000 milliseconds after a copy",
      about: "prop timeout",
      fixture: copyButton(),
      assert: ({ root }) => staysCopiedFor(root, 1000),
      status: "holds",
    },
    {
      id: "CopyButton.timeout.given",
      says: "copied is false again after the timeout a CopyButton is given, also one that changed since it was rendered",
      about: "prop timeout",
      fixture: copyButton({ timeout: 300 }),
      assert: async ({ root, update }) => {
        await staysCopiedFor(root, 300);
        update({ timeout: 2500 });
        await staysCopiedFor(root, 2500);
      },
      status: "holds",
    },
    {
      id: "CopyButton.timeout.loading",
      says: "a timeout that is still loading counts as 1000 milliseconds, also under a theme that gives another",
      about: "prop timeout",
      fixture: fixture("Box", {}),
      assert: async ({ beside, container }) => {
        const loading = unbuilt("CopyButton", { value: link, timeout: stillLoading }, copyControl);
        const components = { CopyButton: { defaultProps: { timeout: 300 } } };
        beside(loading);
        beside({ ...loading, provider: { props: { theme: { components } } } });
        const buttons = container.querySelectorAll("button");
        expect(buttons).toHaveLength(2);
        for (const button of buttons) await staysCopiedFor(button, 1000);
      },
      status: "holds",
    },
  ],
};
