import { expect, test } from "vite-plus/test";
import { partsWith } from "#/tests/made-parts.ts";

const classNames = (given: unknown): string[] =>
  [given]
    .flat(Infinity)
    .flatMap((each) => (typeof each === "string" ? each.split(" ") : []))
    .filter((name) => name !== "");

const handed = (given: unknown): Readonly<Record<string, unknown>> =>
  Object(typeof given === "function" ? given({}, {}, undefined) : given);

const named = (part: string) => `osechi-TextInput-${part}`;

test("a component that gives createParts no options has a root and parts with their own class, attributes and nothing more", () => {
  const given = { title: "mine", attributes: { label: { lang: "ja" } } };
  partsWith(given, undefined, ({ root, part }) => {
    expect(root["title"]).toBe("mine");
    expect(Object.keys(root)).not.toContain("undefined");
    expect(classNames(root["class"])).toEqual([named("root")]);
    expect(part("label")["lang"]).toBe("ja");
    expect(classNames(part("label")["class"])).toEqual([named("label")]);
  });
});

test.each([
  ["its own element", undefined, true],
  ["another component", { wraps: ["input"] }, false],
  [
    "another component inside its own element",
    { wraps: ["input"], outerPart: () => "label" },
    true,
  ],
  ["its own element around a part that it forwards", { forwards: "input" }, false],
])("a root that draws %s takes the focus that autofocus asks for: %j", (_, options, focuses) => {
  partsWith({ autofocus: true }, options, ({ root }) => {
    expect(root["ref"] !== undefined).toBe(focuses);
  });
});

test("a component that wraps another hands it the classes, styles and attributes of each part, with the root's on the root alone", () => {
  const given = {
    classes: { root: "mine", input: "field" },
    styles: { root: { color: "red" }, input: { color: "blue" } },
    attributes: { root: { "aria-label": "Mine" } },
  };
  const options = {
    wraps: ["root", "input"],
    fallback: { "aria-label": () => "Fallback" },
  };
  partsWith(given, options, ({ root }) => {
    expect(Object.keys(root)).toEqual(
      expect.arrayContaining(["classes", "styles", "attributes", "unstyled"]),
    );
    expect(Object.keys(handed(root["classes"]))).toEqual(["input"]);
    expect(classNames(handed(root["classes"])["input"])).toEqual([named("input"), "field"]);
    expect(handed(root["styles"])).toEqual({ input: { color: "blue" } });
    expect(root["attributes"]).toMatchObject({ root: { "aria-label": "Mine" } });
    expect(root["aria-label"]).toBe("Mine");
  });
});

test("a component that wraps another calls the classes function it is given once what it wraps reads them", () => {
  let calls = 0;
  const classes = () => {
    calls += 1;
    return { input: "field" };
  };
  partsWith({ classes }, { wraps: ["input"] }, ({ root }) => {
    expect(calls).toBe(0);
    expect(classNames(handed(root["classes"])["input"])).toContain("field");
    expect(calls).toBe(1);
  });
});

test("a wrapper inside an outer part draws that part, and the root inside it is handed what it wraps", () => {
  const given = {
    classes: { root: "mine", label: "outer", input: "field" },
    styles: { root: { color: "red" } },
    attributes: { label: { title: "outer" } },
  };
  const options = { wraps: ["input"], outerPart: () => "label" };
  partsWith(given, options, ({ root, part }) => {
    expect(root["title"]).toBe("outer");
    expect(classNames(root["class"])).toEqual([named("label"), "outer"]);

    const inside = part("root");
    expect(classNames(inside["class"])).toEqual([named("root"), "mine"]);
    expect(inside["style"]).toEqual({ color: "red" });
    expect(classNames(handed(inside["classes"])["input"])).toEqual([named("input"), "field"]);
  });
});

test("the fallback of a control wins over the same attribute given to the root", () => {
  const given = { attributes: { root: { "aria-label": "root" } } };
  const options = { control: "input", fallback: { "aria-label": () => "own" } };
  partsWith(given, options, ({ root, part }) => {
    expect(root["aria-label"]).toBe("root");
    expect(part("input")["aria-label"]).toBe("own");
  });
});

test("a control is made once, and another part each time it is asked for", () => {
  partsWith({}, { control: "input" }, ({ part }) => {
    expect(part("input")).toBe(part("input"));
    expect(part("label")).not.toBe(part("label"));
  });
});

test("an attribute that a component owns is not written a second time on its control when attributes give it in another case", () => {
  const given = { attributes: { input: { tabindex: 5 }, label: { tabindex: 5 } } };
  partsWith(given, { control: "input", own: { tabIndex: 0 } }, ({ part }) => {
    expect(part("input")["tabIndex"]).toBe(0);
    expect(Object.keys(part("input"))).not.toContain("tabindex");
    expect(part("label")["tabindex"]).toBe(5);
  });
});

test("a component that hides its root by a style writes display none over the consumer's display, and leaves an important one of a root that shows", () => {
  const hiddenWith = (style: unknown, hidden: boolean, read: (style: unknown) => void) =>
    partsWith({ style }, { hiddenByStyle: () => hidden }, ({ root }) => read(root["style"]));

  hiddenWith({ display: "flex" }, true, (style) => expect(style).toEqual({ display: "none" }));
  hiddenWith("display:flex !important", true, (style) => {
    expect(style).toMatch(/display:\s*none;?$/);
    expect(style).not.toContain("important");
  });
  hiddenWith("display:flex !important", false, (style) =>
    expect(style).toBe("display:flex !important"),
  );
});

test("what a component gives a part is read once, and its data attributes, class and style join the part's own", () => {
  let reads = 0;
  const given = () => {
    reads += 1;
    return { "data-active": true, class: "given", style: { color: "red" } };
  };
  partsWith({ classes: { label: "mine" } }, {}, ({ part }) => {
    const label = part("label", given);
    expect(label["data-active"]).toBe(true);
    expect(classNames(label["class"])).toEqual([named("label"), "mine", "given"]);
    expect(label["style"]).toEqual({ color: "red" });
    expect(reads).toBe(1);
  });
});

test("the theme's activeClassName goes on a root and a part that can be pressed, and on no other", () => {
  const theme = { activeClassName: "press" };
  const isEnabled = ({ disabled }: { readonly disabled?: unknown }) => disabled !== true;
  for (const isPressable of [true, false]) {
    const options = { isPressable: () => isPressable };
    partsWith(
      { attributes: { label: { disabled: !isPressable } } },
      options,
      ({ root, part }) => {
        const label = part("label", undefined, isEnabled);
        expect(classNames(root["class"]).includes("press")).toBe(isPressable);
        expect(classNames(label["class"]).includes("press")).toBe(isPressable);
        expect(classNames(part("input")["class"])).not.toContain("press");
      },
      theme,
    );
  }
});
