import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import {
  directionReader,
  type FunctionSpec,
  type Reference,
  type Rendered,
} from "#/spec/format.ts";

const reference = {
  props: ["children", "initialDirection", "detectDirection"],
  parts: [],
  variables: [],
  exports: ["DirectionProvider", "createDirection"],
  factory: false,
  polymorphic: false,
} as const satisfies Reference;

type Control = "ltr" | "rtl" | "toggle";

const pageOf = ({ container }: Rendered) => container.ownerDocument.documentElement;

const shownIn = ({ container }: Rendered) => container.querySelector("output")?.textContent;

const press = ({ container }: Rendered, control: Control) =>
  [...container.querySelectorAll("button")]
    .find(({ textContent }) => textContent === control)
    ?.click();

const heard = () => new Promise<void>((resolve) => setTimeout(resolve));

async function expectHeld(rendered: Rendered, direction: string, when: string): Promise<void> {
  await heard();
  expect(shownIn(rendered), when).toBe(direction);
}

export const directionProviderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "DirectionProvider.exports.provider",
      says: "the library exports DirectionProvider",
      about: "export DirectionProvider",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.DirectionProvider, "DirectionProvider").toBe("function");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.exports.reader",
      says: "the library exports createDirection",
      about: "export createDirection",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.createDirection, "createDirection").toBe("function");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.children.no-element",
      says: "a DirectionProvider renders its children as they are, with no element of its own",
      about: "prop children",
      fixture: fixture("DirectionProvider", {}, [fixture("Box", {}, "Content")]),
      assert: ({ root, container }) => {
        expect(root.textContent, "the root's text").toBe("Content");
        expect(container.firstElementChild, "the first element in the container").toBe(root);
        expect(container.childElementCount, "the elements in the container").toBe(1);
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.initial.default-ltr",
      says: "a DirectionProvider given no initialDirection holds ltr while <html> has no dir",
      about: "prop initialDirection",
      fixture: fixture("DirectionProvider", {}, directionReader),
      assert: async (rendered) => {
        expect(shownIn(rendered), "at the mount").toBe("ltr");
        await expectHeld(rendered, "ltr", "after the mount");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.initial.given",
      says: "a DirectionProvider holds the initialDirection it is given while <html> has no dir",
      about: "prop initialDirection",
      fixture: fixture("DirectionProvider", { initialDirection: "rtl" }, directionReader),
      assert: async (rendered) => {
        expect(shownIn(rendered), "at the mount").toBe("rtl");
        await expectHeld(rendered, "rtl", "after the mount");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.initial.writes-no-dir",
      says: "a DirectionProvider given initialDirection writes no dir on <html> when it mounts",
      about: "prop initialDirection",
      fixture: fixture("DirectionProvider", { initialDirection: "rtl" }, directionReader),
      assert: async (rendered) => {
        await heard();
        expect(pageOf(rendered).hasAttribute("dir"), "dir on <html>").toBe(false);
        expect(getComputedStyle(rendered.root).direction, "the children's direction").toBe("ltr");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.initial.read-once",
      says: "a DirectionProvider reads initialDirection once, so a later one changes nothing",
      about: "prop initialDirection",
      fixture: fixture("DirectionProvider", { initialDirection: "rtl" }, directionReader),
      assert: async (rendered) => {
        rendered.update({ initialDirection: "ltr" });
        await expectHeld(rendered, "rtl", "after initialDirection changed");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.detect.takes-the-page",
      says: "a DirectionProvider takes the dir <html> has when it mounts over its initialDirection",
      about: "prop detectDirection",
      fixture: {
        ...fixture("DirectionProvider", { initialDirection: "ltr" }, directionReader),
        pageDir: "rtl",
      },
      assert: (rendered) => {
        expect(shownIn(rendered), "at the mount").toBe("rtl");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.detect.no-direction",
      says: "a DirectionProvider keeps its direction while the dir of <html> is not ltr or rtl, at the mount and after a change",
      about: "prop detectDirection",
      fixture: {
        ...fixture("DirectionProvider", { initialDirection: "rtl" }, directionReader),
        pageDir: "auto",
      },
      assert: async (rendered) => {
        expect(shownIn(rendered), "at the mount").toBe("rtl");
        for (const value of ["", "RTL", "LTR", "auto"]) {
          pageOf(rendered).setAttribute("dir", value);
          await expectHeld(rendered, "rtl", `dir="${value}"`);
        }
        pageOf(rendered).removeAttribute("dir");
        await expectHeld(rendered, "rtl", "no dir");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.detect.follows-the-page",
      says: "a DirectionProvider follows each later change of the dir of <html>",
      about: "prop detectDirection",
      fixture: fixture("DirectionProvider", { detectDirection: true }, directionReader),
      assert: async (rendered) => {
        for (const value of ["rtl", "ltr", "rtl"]) {
          pageOf(rendered).setAttribute("dir", value);
          await expectHeld(rendered, value, `dir="${value}"`);
        }
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.detect.off",
      says: "a DirectionProvider with detectDirection={false} keeps its own direction, whatever dir <html> has at the mount or after it",
      about: "prop detectDirection",
      fixture: {
        ...fixture("DirectionProvider", { detectDirection: false }, directionReader),
        pageDir: "rtl",
      },
      assert: async (rendered) => {
        await expectHeld(rendered, "ltr", "after the mount");
        pageOf(rendered).setAttribute("dir", "ltr");
        pageOf(rendered).setAttribute("dir", "rtl");
        await expectHeld(rendered, "ltr", "after a change");
        expect(pageOf(rendered).getAttribute("dir"), "dir on <html>").toBe("rtl");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.detect.turned-on-later",
      says: "a detectDirection turned on after the mount reads nothing until the dir of <html> changes again",
      about: "prop detectDirection",
      fixture: {
        ...fixture("DirectionProvider", { detectDirection: false }, directionReader),
        pageDir: "rtl",
      },
      assert: async (rendered) => {
        rendered.update({ detectDirection: true });
        await expectHeld(rendered, "ltr", "once it is on");
        pageOf(rendered).setAttribute("dir", "rtl");
        await expectHeld(rendered, "rtl", "after a change");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.detect.turned-off-later",
      says: "a detectDirection turned off after the mount ends the following",
      about: "prop detectDirection",
      fixture: fixture("DirectionProvider", {}, directionReader),
      assert: async (rendered) => {
        pageOf(rendered).setAttribute("dir", "rtl");
        await expectHeld(rendered, "rtl", "while it is on");
        rendered.update({ detectDirection: false });
        pageOf(rendered).setAttribute("dir", "ltr");
        await expectHeld(rendered, "rtl", "once it is off");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.set.holds-and-writes",
      says: "setDirection gives the direction to the readers and writes it on <html>, with detectDirection or without",
      about: "export createDirection",
      fixture: fixture("DirectionProvider", {}, directionReader),
      assert: async (rendered) => {
        for (const detectDirection of [true, false]) {
          rendered.update({ detectDirection });
          for (const direction of ["rtl", "ltr"] as const) {
            press(rendered, direction);
            await expectHeld(rendered, direction, `set ${direction}`);
            expect(pageOf(rendered).getAttribute("dir"), "dir on <html>").toBe(direction);
          }
        }
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.set.same-writes-nothing",
      says: "setDirection writes nothing on <html> when <html> already has that direction",
      about: "export createDirection",
      fixture: {
        ...fixture("DirectionProvider", { detectDirection: false }, directionReader),
        pageDir: "rtl",
      },
      assert: async (rendered) => {
        const writes: MutationRecord[] = [];
        const watching = new MutationObserver((records) => writes.push(...records));
        watching.observe(pageOf(rendered), { attributeFilter: ["dir"] });
        press(rendered, "rtl");
        await expectHeld(rendered, "rtl", "set rtl");
        watching.disconnect();
        expect(writes.length, "the writes of dir").toBe(0);
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.toggle.flips",
      says: "toggleDirection gives the other direction, from ltr and from rtl, and writes it on <html>",
      about: "export createDirection",
      fixture: fixture("DirectionProvider", {}, directionReader),
      assert: async (rendered) => {
        for (const direction of ["rtl", "ltr", "rtl"]) {
          press(rendered, "toggle");
          await expectHeld(rendered, direction, `toggled to ${direction}`);
          expect(pageOf(rendered).getAttribute("dir"), "dir on <html>").toBe(direction);
        }
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.nested.nearest",
      says: "createDirection reads the nearest DirectionProvider, whatever an outer one holds",
      about: "export createDirection",
      fixture: fixture("DirectionProvider", { initialDirection: "ltr" }, [
        fixture(
          "DirectionProvider",
          { initialDirection: "rtl", detectDirection: false },
          directionReader,
        ),
      ]),
      assert: async (rendered) => {
        await expectHeld(rendered, "rtl", "after the mount");
        pageOf(rendered).setAttribute("dir", "ltr");
        await expectHeld(rendered, "rtl", "after the outer one follows <html>");
      },
      status: "holds",
    },
    {
      id: "DirectionProvider.outside.ltr-and-inert",
      says: "outside a DirectionProvider createDirection gives ltr, and its setters change nothing",
      about: "export createDirection",
      fixture: fixture("Box", {}, directionReader),
      assert: async (rendered) => {
        for (const control of ["rtl", "toggle"] as const) {
          press(rendered, control);
          await expectHeld(rendered, "ltr", `after ${control}`);
          expect(pageOf(rendered).hasAttribute("dir"), "dir on <html>").toBe(false);
        }
      },
      status: "holds",
    },
  ],
};
