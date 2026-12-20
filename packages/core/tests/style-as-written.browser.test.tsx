import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Headless from "#/src/headless.ts";
import type * as Library from "#/src/index.ts";

const { Box, Collapse, Tabs } = (await import("#/dist/index.js")) as typeof Library;
const { bindSlot } = (await import("#/dist/headless.js")) as typeof Headless;

function mounted(view: () => unknown) {
  const host = document.createElement("div");
  host.style.cssText = "width: 300px; display: flex; align-items: flex-start";
  document.body.append(host);
  const dispose = render(view as never, host);
  return {
    root: host.firstElementChild as HTMLElement,
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function plainWith(host: HTMLElement, style: string): HTMLElement {
  const plain = document.createElement("div");
  plain.setAttribute("style", style);
  plain.textContent = "x";
  host.append(plain);
  return plain;
}

test.each([
  ["width: -webkit-fill-available; width: -moz-available", "width"],
  ["color: rgb(1, 2, 3); color: color(nonsense)", "color"],
] as const)(
  "a string style that gives %s keeps the earlier value the engine takes, as a plain element does",
  (style, property) => {
    using page = mounted(() => <Box style={style}>x</Box>);
    const plain = plainWith(page.host, style);
    expect(getComputedStyle(page.root)[property]).toBe(getComputedStyle(plain)[property]);
  },
);

test.each([
  "--x: {a; b}; color: rgb(1, 2, 3)",
  "--x: [a; b]; color: rgb(1, 2, 3)",
  'content: "a\n; color: rgb(1, 2, 3)',
])(
  "a string style that gives %j keeps the declaration after it, as a plain element does",
  (style) => {
    using page = mounted(() => <Box style={style}>x</Box>);
    const plain = plainWith(page.host, style);
    expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
    expect(getComputedStyle(plain).color).toBe("rgb(1, 2, 3)");
  },
);

test.each(["--x: aurl([a)", "--x: myurl({a)"])(
  "a string style that gives %j keeps the next entry of a style list",
  (style) => {
    using page = mounted(() => <Box style={[style, { color: "rgb(1, 2, 3)" }]}>x</Box>);
    expect(getComputedStyle(page.root).color).toBe("rgb(1, 2, 3)");
  },
);

test.each(["--x: #url(a(b); color: rgb(1, 2, 3)", "--x: a\\ url(a(b); color: rgb(1, 2, 3)"])(
  "a string style that gives %j keeps the next entry of a style list",
  (style) => {
    using page = mounted(() => (
      <>
        <Box style={[style, { "background-color": "rgb(4, 5, 6)" }]}>x</Box>
        <Collapse expanded style={[style, { "background-color": "rgb(4, 5, 6)" }] as never}>
          x
        </Collapse>
      </>
    ));
    const [box, collapse] = [...page.host.children] as HTMLElement[];
    expect(getComputedStyle(box).backgroundColor).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(collapse).backgroundColor).toBe("rgb(4, 5, 6)");
  },
);

test("a string style that gives a url spelled with a hex escape keeps the declaration after it, as a plain element does", () => {
  const style = "--x: \\75 rl(a(b); color: rgb(1, 2, 3)";
  using page = mounted(() => (
    <>
      <Box style={[style, { "background-color": "rgb(4, 5, 6)" }]}>x</Box>
      <Collapse expanded style={style as never}>
        x
      </Collapse>
    </>
  ));
  const [box, collapse] = [...page.host.children] as HTMLElement[];
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(1, 2, 3)");
  expect(getComputedStyle(box).color).toBe("rgb(1, 2, 3)");
  expect(getComputedStyle(box).backgroundColor).toBe("rgb(4, 5, 6)");
  expect(getComputedStyle(collapse).color).toBe("rgb(1, 2, 3)");
});

test("a string style on Collapse keeps the earlier value when a later one is only a comment, as a plain element does", () => {
  const style = "color: rgb(1, 2, 3); color: /* placeholder */";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(1, 2, 3)");
  expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
});

test("a string style on Collapse drops an at-keyword property name, as a plain element does", () => {
  const style = "color: rgb(1, 2, 3); @color: rgb(4, 5, 6)";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(1, 2, 3)");
  expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
});

test("a string style on Collapse drops a comment in a property name, as a plain element does", () => {
  const style = "color/*x*/: rgb(1, 2, 3)";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(1, 2, 3)");
  expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
});

test("a string style on Collapse keeps a comment between two name parts from joining them, as a plain element does", () => {
  const style = "col/*x*/or: rgb(1, 2, 3)";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(0, 0, 0)");
  expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
});

test("a string style on Collapse drops a custom property whose name a comment splits, as a plain element does", () => {
  const style = "--fo/*x*/o: 1; color: var(--fo\\ o, rgb(9, 9, 9))";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(9, 9, 9)");
  expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
  expect(getComputedStyle(page.root).getPropertyValue("--fo o")).toBe(
    getComputedStyle(plain).getPropertyValue("--fo o"),
  );
});

test("a string style on Collapse keeps a comment after a hex escape from joining the name, as a plain element does", () => {
  const style = "\\63/*x*/olor: rgb(1, 2, 3)";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(0, 0, 0)");
  expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
});

test("a string style on Collapse keeps a mismatched closer open, as a plain element does", () => {
  const style = "--x: {a]; color: rgb(1, 2, 3); --y: 1}";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(0, 0, 0)");
  expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
});

test("a string style on Collapse keeps an at-keyword after an exclamation, as a plain element does", () => {
  const style = "color: rgb(1, 2, 3) !@important";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).color).toBe("rgb(0, 0, 0)");
  expect(getComputedStyle(page.root).color).toBe(getComputedStyle(plain).color);
});

test("a string style on Collapse keeps an escaped exclamation before important, as a plain element does", () => {
  const style = "font-family: a\\!important; color: rgb(1, 2, 3)";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).fontFamily.replaceAll('"', "")).toBe("a!important");
  expect({
    fontFamily: getComputedStyle(page.root).fontFamily,
    color: getComputedStyle(page.root).color,
  }).toEqual({
    fontFamily: getComputedStyle(plain).fontFamily,
    color: getComputedStyle(plain).color,
  });
});

test("a string style on Collapse sets a custom property whose name holds an escaped space, as a plain element does", () => {
  const style = "--x\\ : 1; color: rgb(1, 2, 3)";
  using page = mounted(() => (
    <Collapse expanded style={style as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, style);
  expect(getComputedStyle(plain).getPropertyValue("--x ")).toBe("1");
  expect({
    decoded: getComputedStyle(page.root).getPropertyValue("--x "),
    escaped: getComputedStyle(page.root).getPropertyValue("--x\\ "),
    color: getComputedStyle(page.root).color,
  }).toEqual({
    decoded: getComputedStyle(plain).getPropertyValue("--x "),
    escaped: getComputedStyle(plain).getPropertyValue("--x\\ "),
    color: getComputedStyle(plain).color,
  });
});

test.each([
  ["--on: ; color: var(--on) rgb(1, 2, 3)", "color"],
  ["--gap:; padding-left: calc(var(--gap, 40px) + 3px)", "paddingLeft"],
] as const)(
  "a string style that gives a custom property an empty value, %s, sets it, as a plain element does",
  (style, property) => {
    using page = mounted(() => <Box style={style}>x</Box>);
    const plain = plainWith(page.host, style);
    expect(getComputedStyle(page.root)[property]).toBe(getComputedStyle(plain)[property]);
  },
);

test("a string style on Collapse that gives a custom property an empty value sets it", () => {
  using page = mounted(() => (
    <Collapse expanded style={"--on: ; color: var(--on) rgb(1, 2, 3)" as never}>
      x
    </Collapse>
  ));
  expect(getComputedStyle(page.root).color).toBe("rgb(1, 2, 3)");
});

const escapedLineBreaks = 'font-family: "a\\\r\nb"; --label: "x\\\r\ny"';

function quotedValues(element: HTMLElement) {
  const computed = getComputedStyle(element);
  return { fontFamily: computed.fontFamily, label: computed.getPropertyValue("--label") };
}

test("a string style on Box keeps a quoted value whose backslash escapes a CR LF line break, as a plain element does", () => {
  using page = mounted(() => <Box style={escapedLineBreaks}>x</Box>);
  const plain = plainWith(page.host, escapedLineBreaks);
  expect(quotedValues(plain).label).not.toBe("");
  expect(quotedValues(page.root)).toEqual(quotedValues(plain));
});

test("a string style on Collapse keeps a quoted value whose backslash escapes a CR LF line break, as a plain element does", () => {
  using page = mounted(() => (
    <Collapse expanded style={escapedLineBreaks as never}>
      x
    </Collapse>
  ));
  const plain = plainWith(page.host, escapedLineBreaks);
  expect(quotedValues(plain).label).not.toBe("");
  expect(quotedValues(page.root)).toEqual(quotedValues(plain));
});

test.each(["font-family: a\\ ; color: rgb(1, 2, 3)", "font-family: a\\\t; color: rgb(1, 2, 3)"])(
  "a string style that gives %j keeps the escaped white space at the end of a value on Box and Collapse, as a plain element does",
  (style) => {
    using page = mounted(() => (
      <>
        <Box style={style}>x</Box>
        <Collapse expanded style={style as never}>
          x
        </Collapse>
      </>
    ));
    const [box, collapse] = [...page.host.children] as HTMLElement[];
    const plain = plainWith(page.host, style);
    const look = (element: HTMLElement) => {
      const computed = getComputedStyle(element);
      return { fontFamily: computed.fontFamily, color: computed.color };
    };
    expect(look(plain).color).toBe("rgb(1, 2, 3)");
    expect({ box: look(box), collapse: look(collapse) }).toEqual({
      box: look(plain),
      collapse: look(plain),
    });
  },
);

test("a longhand after its shorthand in a string style wins over the part's own value of the longhand", () => {
  using page = mounted(() => (
    <Box styles={{ root: { "margin-top": "10px" } }} style="margin: 0; margin-top: 5px">
      x
    </Box>
  ));
  expect(getComputedStyle(page.root).marginTop).toBe("5px");
});

test("a shorthand in a string style wins over the part's own longhand that follows the same shorthand", () => {
  using page = mounted(() => (
    <Box styles={{ root: { padding: "1px", "padding-left": "10px" } }} style="padding: 0">
      x
    </Box>
  ));
  expect(getComputedStyle(page.root).paddingLeft).toBe("0px");
});

test("a longhand after its shorthand in an object style wins over the part's own value of the longhand", () => {
  using page = mounted(() => (
    <Box styles={{ root: { "margin-top": "10px" } }} style={{ margin: "0", "margin-top": "5px" }}>
      x
    </Box>
  ));
  expect(getComputedStyle(page.root).marginTop).toBe("5px");
});

test("a shorthand in a string style wins over a behaviour's longhand that follows the same shorthand", () => {
  const bound = bindSlot({ style: "padding: 0" }, {}, () => ({
    style: { padding: "1px", "padding-left": "10px" },
  }));
  using page = mounted(() => <div style={bound.style as string}>x</div>);
  expect(getComputedStyle(page.root).paddingLeft).toBe("0px");
});

test("a string style whose shorthand changes keeps the longhand written after it", () => {
  const [wide, setWide] = createSignal(false);
  using page = mounted(() => (
    <Box style={`padding: ${wide() ? 20 : 4}px; padding-left: 10px`}>x</Box>
  ));
  setWide(true);
  flush();
  expect({
    top: getComputedStyle(page.root).paddingTop,
    left: getComputedStyle(page.root).paddingLeft,
  }).toEqual({ top: "20px", left: "10px" });
});

test("a declaration marked important in a string style beats an important rule of the page", () => {
  const sheet = document.createElement("style");
  sheet.textContent = "[data-important-probe] { color: rgb(9, 9, 9) !important; }";
  document.head.append(sheet);
  using page = mounted(() => (
    <Box data-important-probe="" style="color: rgb(1, 2, 3) !important">
      x
    </Box>
  ));
  const color = getComputedStyle(page.root).color;
  sheet.remove();
  expect(color).toBe("rgb(1, 2, 3)");
});

test("a hidden panel kept mounted with display none keeps a string style and hides", () => {
  using page = mounted(() => (
    <Tabs defaultValue="a" keepMounted keepMountedMode="display-none">
      <Tabs.List>
        <Tabs.Tab value="a">A</Tabs.Tab>
        <Tabs.Tab value="b">B</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="a">Panel A</Tabs.Panel>
      <Tabs.Panel value="b" style="color: rgb(1, 2, 3); display: block">
        Panel B
      </Tabs.Panel>
    </Tabs>
  ));
  const inactive = page.host.querySelectorAll<HTMLElement>('[role="tabpanel"]')[1];
  expect({ display: inactive.style.display, color: inactive.style.color }).toEqual({
    display: "none",
    color: "rgb(1, 2, 3)",
  });
});
