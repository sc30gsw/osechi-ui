import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import type { HotkeyItem, HotkeyItemOptions } from "#/src/types.ts";

type Press = Pick<KeyboardEventInit, "key" | "code"> & {
  readonly held?: string;
  readonly on?: EventTarget;
  readonly isComposing?: boolean;
};

function press({ key, code, held = "", on = document.body, isComposing }: Press): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key,
    code,
    altKey: held.includes("alt"),
    ctrlKey: held.includes("ctrl"),
    metaKey: held.includes("meta"),
    shiftKey: held.includes("shift"),
    isComposing,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  on.dispatchEvent(event);
  return event;
}

function recorder() {
  const ran: string[] = [];
  const item = (hotkey: string, options?: HotkeyItemOptions): HotkeyItem => [
    hotkey,
    () => ran.push(hotkey),
    options,
  ];
  return { ran, item };
}

function onThePage<E extends Element>(element: E, run: (element: E) => void): void {
  document.body.append(element);
  try {
    run(element);
  } finally {
    element.remove();
  }
}

export const createHotkeysSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createHotkeys.page.runs-on-a-key",
      says: "runs an item's handler with the event when its hotkey is pressed anywhere on the page, on an element that is not HTML too",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const events: KeyboardEvent[] = [];
        mount(() => library.createHotkeys([["shift+ctrl+S", (event) => events.push(event)]]));
        const onBody = press({ key: "S", held: "ctrl shift" });
        onThePage(document.createElementNS("http://www.w3.org/2000/svg", "svg"), (svg) => {
          const onSvg = press({ key: "S", held: "ctrl shift", on: svg });
          expect(events).toEqual([onBody, onSvg]);
        });
      },
    },
    {
      id: "createHotkeys.match.exact-modifiers",
      says: "runs only for exactly the modifiers the hotkey names, and not with one missing, one more, or another in its place",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        const named = ["alt", "ctrl", "meta", "shift"] as const;
        const together = ["", ...named, "alt ctrl", "alt shift", "ctrl shift", "meta shift"];
        const hotkeyOf = (held: string) => [...held.split(" ").filter(Boolean), "k"].join("+");
        mount(() => library.createHotkeys(together.map((held) => item(hotkeyOf(held)))));
        for (const held of together) press({ key: "k", held });
        press({ key: "k", held: "alt meta" });
        press({ key: "j" });
        expect(ran).toEqual(together.map(hotkeyOf));
      },
    },
    {
      id: "createHotkeys.match.mod",
      says: "reads mod as Ctrl or Meta: runs with either and with neither runs nothing, nor with another modifier beside it",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        mount(() => library.createHotkeys([item("mod+P")]));
        const runs = ["ctrl", "meta", "", "shift", "meta alt", "ctrl shift"].map((held) => {
          const before = ran.length;
          press({ key: "P", held });
          return ran.length > before;
        });
        expect(runs).toEqual([true, true, false, false, false, false]);
      },
    },
    {
      id: "createHotkeys.keys.names",
      says: "takes a key as its character or its name, in any case and in any place, with spaces around it",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const pressedBy: readonly (readonly [key: string, names: readonly string[]])[] = [
          ["k", ["k", "K", " k "]],
          [" ", ["space", "Space"]],
          ["+", ["[plus]", "plus"]],
          ["-", ["-", "minus"]],
          ["*", ["*", "asterisk"]],
          ["/", ["/", "slash"]],
          ["Escape", ["Escape", "escape", "esc", "ESC"]],
          ["Enter", ["enter"]],
          ["ArrowUp", ["ArrowUp"]],
          ["PageDown", ["pagedown"]],
        ];
        const { ran, item } = recorder();
        const written = pressedBy.flatMap(([, names]) =>
          names.flatMap((name) => [`shift+${name}`, `${name} + SHIFT`]),
        );
        mount(() => library.createHotkeys(written.map((hotkey) => item(hotkey))));
        for (const [key] of pressedBy) press({ key, held: "shift" });
        expect(ran).toEqual(written);
      },
    },
    {
      id: "createHotkeys.keys.first-of-two",
      says: "takes the first key of a hotkey that names two, and runs nothing for one that names none or whose first key is empty",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        mount(() =>
          library.createHotkeys([
            item("mod+S+A"),
            item("ctrl+[plus]+[plus]"),
            item("ctrl"),
            item("ctrl++A"),
          ]),
        );
        for (const key of ["s", "a", "+", "Control"]) press({ key, held: "ctrl" });
        expect(ran).toEqual(["mod+S+A", "ctrl+[plus]+[plus]"]);
      },
    },
    {
      id: "createHotkeys.keys.short-arrow-names",
      says: "takes up, down, left and right for the arrow keys",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        const names = ["up", "down", "left", "right"];
        mount(() => library.createHotkeys(names.map((name) => item(name))));
        for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) press({ key });
        expect(ran).toEqual(names);
      },
    },
    {
      id: "createHotkeys.physical.code-names",
      says: "with usePhysicalKeys, compares the key's code whatever character the layout gives, for a letter and for a key written as its code",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        const physical = { usePhysicalKeys: true };
        const byCode = ["A", "KeyA", "Digit1", "Numpad1"];
        mount(() => library.createHotkeys(byCode.map((hotkey) => item(hotkey, physical))));
        press({ key: "ф", code: "KeyA" });
        press({ key: "&", code: "Digit1" });
        press({ key: "1", code: "Numpad1" });
        press({ key: "a", code: "KeyQ" });
        expect(ran).toEqual(byCode);
      },
    },
    {
      id: "createHotkeys.physical.off-by-default",
      says: "without usePhysicalKeys, compares the character: a letter in another layout does not match, and KeyA is the letter a",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        mount(() => library.createHotkeys([item("mod+k"), item("mod+KeyK")]));
        press({ key: "n", code: "KeyK", held: "ctrl" });
        expect(ran).toEqual([]);
        press({ key: "k", code: "KeyN", held: "ctrl" });
        expect(ran).toEqual(["mod+k", "mod+KeyK"]);
      },
    },
    {
      id: "createHotkeys.physical.digit-by-character",
      says: "with usePhysicalKeys, a digit names the digit key above the letters and not the one on the numpad",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        mount(() => library.createHotkeys([item("1", { usePhysicalKeys: true })]));
        press({ key: "1", code: "Numpad1" });
        expect(ran).toEqual([]);
        press({ key: "&", code: "Digit1" });
        expect(ran).toEqual(["1"]);
      },
    },
    {
      id: "createHotkeys.default.prevented-unless-opted-out",
      says: "prevents a matching key's default unless every item it matches sets preventDefault to false, and leaves a key no item matches",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { item } = recorder();
        mount(() =>
          library.createHotkeys([
            item("ctrl+s"),
            item("ctrl+a", { usePhysicalKeys: true }),
            item("ctrl+d", { preventDefault: false }),
          ]),
        );
        const prevented = [
          { key: "s", code: "KeyS" },
          { key: "a", code: "KeyA" },
          { key: "d", code: "KeyD" },
          { key: "f", code: "KeyF" },
        ].map((pressed) => press({ ...pressed, held: "ctrl" }).defaultPrevented);
        expect(prevented).toEqual([true, true, false, false]);
      },
    },
    {
      id: "createHotkeys.list.runs-every-match-in-order",
      says: "runs every item of its list that the key matches, in the order of the list",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        mount(() => library.createHotkeys([item("mod+k"), item("shift+k"), item("ctrl+K")]));
        press({ key: "k", held: "ctrl" });
        expect(ran).toEqual(["mod+k", "ctrl+K"]);
      },
    },
    {
      id: "createHotkeys.list.live-on-one-listener",
      says: "runs the list the accessor gives when the key is pressed, and adds no listener again when it changes",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal, replaced }) => {
        const added: string[] = [];
        const add = window.addEventListener.bind(window);
        const restore = replaced(window, "addEventListener", ((
          ...args: Parameters<typeof window.addEventListener>
        ) => {
          added.push(args[0]);
          add(...args);
        }) as typeof window.addEventListener);
        try {
          const { ran, item } = recorder();
          const [items, setItems] = createSignal<readonly HotkeyItem[]>([item("a")]);
          mount(() => library.createHotkeys(items));
          press({ key: "a" });
          setItems([item("b")]);
          flush();
          press({ key: "a" });
          press({ key: "b" });
          expect(ran).toEqual(["a", "b"]);
          expect(added.filter((type) => type === "keydown")).toHaveLength(1);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createHotkeys.ignored.tags",
      says: "ignores a key from an input, a textarea or a select by default, and from exactly the tags given otherwise",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount }) => {
        const runsFrom = (tagsToIgnore?: readonly string[]) => {
          const { ran, item } = recorder();
          mount(() => library.createHotkeys([item("a")], tagsToIgnore));
          const from = ["input", "textarea", "select", "div"].filter((tag) => {
            const before = ran.length;
            onThePage(document.createElement(tag), (on) => press({ key: "a", on }));
            return ran.length > before;
          });
          unmount();
          return from;
        };
        expect(runsFrom()).toEqual(["div"]);
        expect(runsFrom([])).toEqual(["input", "textarea", "select", "div"]);
        expect(runsFrom(["DIV"])).toEqual(["input", "textarea", "select"]);
      },
    },
    {
      id: "createHotkeys.ignored.editable",
      says: "ignores a key from an editable element and from inside it, unless triggerOnContentEditable is true",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount }) => {
        const editable = document.createElement("div");
        editable.contentEditable = "true";
        const inside = document.createElement("b");
        editable.append(inside);
        onThePage(editable, () => {
          const runs = [undefined, false, true].map((triggerOnContentEditable) => {
            const { ran, item } = recorder();
            mount(() => library.createHotkeys([item("a")], undefined, triggerOnContentEditable));
            press({ key: "a", on: editable });
            press({ key: "a", on: inside });
            unmount();
            return ran.length;
          });
          expect(runs).toEqual([0, 0, 2]);
        });
      },
    },
    {
      id: "createHotkeys.ignored.any-element-any-case",
      says: "reads a tag to ignore in any case, and ignores an element that is not HTML by its tag too",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        mount(() => library.createHotkeys([item("a")], ["input", "svg"]));
        onThePage(document.createElement("input"), (on) => press({ key: "a", on }));
        onThePage(document.createElementNS("http://www.w3.org/2000/svg", "svg"), (on) =>
          press({ key: "a", on }),
        );
        expect(ran).toEqual([]);
        press({ key: "a" });
        expect(ran).toEqual(["a"]);
      },
    },
    {
      id: "createHotkeys.ignored.open-shadow-root",
      says: "ignores a key typed in an input inside an open shadow root, as in any input",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        mount(() => library.createHotkeys([item("a")]));
        onThePage(document.createElement("div"), (host) => {
          const root = host.attachShadow({ mode: "open" });
          const input = root.appendChild(document.createElement("input"));
          press({ key: "a", on: input });
          expect(ran).toEqual([]);
          press({ key: "a", on: host });
          expect(ran).toEqual(["a"]);
        });
      },
    },
    {
      id: "createHotkeys.prevented.leaves-a-handled-key",
      says: "leaves a key whose default is prevented: one a widget's getHotkeyHandler took, and one an earlier createHotkeys took",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const ran: string[] = [];
        mount(() => {
          library.createHotkeys([
            ["Escape", () => ran.push("first")],
            ["a", () => ran.push("first keeps the default"), { preventDefault: false }],
          ]);
          library.createHotkeys([
            ["Escape", () => ran.push("second")],
            ["a", () => ran.push("second after it")],
          ]);
        });
        onThePage(document.createElement("div"), (widget) => {
          const close = library.getHotkeyHandler([["Escape", () => ran.push("widget")]]);
          widget.addEventListener("keydown", close);
          press({ key: "Escape", on: widget });
        });
        expect(ran.splice(0)).toEqual(["widget"]);
        press({ key: "Escape" });
        expect(ran.splice(0)).toEqual(["first"]);
        press({ key: "a" });
        expect(ran).toEqual(["first keeps the default", "second after it"]);
      },
    },
    {
      id: "createHotkeys.composing.runs-nothing",
      says: "runs nothing for a key pressed while an input method composes text",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const { ran, item } = recorder();
        mount(() => library.createHotkeys([item("Enter")]));
        const confirming = press({ key: "Enter", isComposing: true });
        expect([ran, confirming.defaultPrevented]).toEqual([[], false]);
        press({ key: "Enter" });
        expect(ran).toEqual(["Enter"]);
      },
    },
    {
      id: "createHotkeys.lifecycle.dispose-removes-the-listener",
      says: "runs nothing once its owner is disposed",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount }) => {
        const { ran, item } = recorder();
        mount(() => library.createHotkeys([item("ctrl+s")]));
        press({ key: "s", held: "ctrl" });
        unmount();
        press({ key: "s", held: "ctrl" });
        expect(ran).toEqual(["ctrl+s"]);
      },
    },
    {
      id: "createHotkeys.handler.runs-for-one-element",
      says: "getHotkeyHandler runs the items for keys of the element it is given to, an input included, and prevents the default as createHotkeys does",
      status: "holds",
      env: "browser",
      check: ({ library }) => {
        const { ran, item } = recorder();
        const handler = library.getHotkeyHandler([
          item("ctrl+S"),
          item("A", { usePhysicalKeys: true }),
          item("ctrl+d", { preventDefault: false }),
        ]);
        onThePage(document.createElement("input"), (input) => {
          input.addEventListener("keydown", handler);
          const prevented = [
            press({ key: "S", code: "KeyS", held: "ctrl", on: input }),
            press({ key: "ф", code: "KeyA", on: input }),
            press({ key: "d", code: "KeyD", held: "ctrl", on: input }),
            press({ key: "S", code: "KeyS", held: "ctrl" }),
          ].map((event) => event.defaultPrevented);
          expect(ran).toEqual(["ctrl+S", "A", "ctrl+d"]);
          expect(prevented).toEqual([true, true, false, false]);
        });
      },
    },
    {
      id: "createHotkeys.server.no-browser-read",
      says: "adds no listener and reads no browser global while the server renders",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            library.createHotkeys([["mod+K", () => undefined]]);
            library.getHotkeyHandler([["mod+K", () => undefined]]);
            return "";
          });
        });
        expect(touched).toEqual([]);
      },
    },
  ],
};
