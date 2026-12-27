import { createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { OsechiProvider } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const hosts: HTMLElement[] = [];
const disposals: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposals.splice(0)) dispose();
  for (const host of hosts.splice(0)) host.remove();
  vi.restoreAllMocks();
});

type Setup = Partial<Library.OsechiProviderProps>;

function mounted(setup: Setup, schemes: ("light" | "dark" | undefined)[] = ["light"]) {
  const host = document.createElement("div");
  host.id = "resolved";
  const islands = schemes.map((scheme) => {
    const island = document.createElement("div");
    if (scheme !== undefined) island.setAttribute("data-osechi-color-scheme", scheme);
    return island;
  });
  const nested = islands.reduceRight<HTMLElement | undefined>((inner, island) => {
    if (inner !== undefined) island.append(inner);
    return island;
  }, undefined);
  if (nested === undefined) throw new Error("no island");
  host.append(nested);
  document.body.append(host);
  hosts.push(host);
  disposals.push(
    render(
      () =>
        createComponent(OsechiProvider, {
          cssVariablesSelector: "#resolved",
          ...setup,
          children: undefined,
        }),
      host,
    ),
  );
  flush();
  return { host, islands };
}

const read = (element: Element, name: string) =>
  getComputedStyle(element).getPropertyValue(name).trim();

test(
  "variables are written on the selector and read below it",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const { host, islands } = mounted({
      cssVariablesResolver: () => ({ variables: { "--probe-gap": "7px" } }),
    });
    expect(read(host, "--probe-gap")).toBe("7px");
    expect(read(islands[0], "--probe-gap")).toBe("7px");
  },
);

test(
  "light and dark values follow the nearest colour scheme, nested islands included",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const { islands } = mounted(
      {
        cssVariablesResolver: () => ({
          variables: { "--probe-both": "1px" },
          light: { "--probe-tone": "rgb(255, 0, 0)", "--probe-both": "2px" },
          dark: { "--probe-tone": "rgb(0, 0, 255)" },
        }),
      },
      ["dark", "light", "dark"],
    );
    const [outer, middle, inner] = islands;
    expect(read(outer, "--probe-tone"), "outer dark").toBe("rgb(0, 0, 255)");
    expect(read(middle, "--probe-tone"), "light inside dark").toBe("rgb(255, 0, 0)");
    expect(read(inner, "--probe-tone"), "dark inside light").toBe("rgb(0, 0, 255)");
    expect(read(outer, "--probe-both"), "dark takes variables").toBe("1px");
    expect(read(middle, "--probe-both"), "light takes its own").toBe("2px");
  },
);

test(
  "a value given for one scheme leaves the other scheme with no value, so the fallback of var() applies",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const { islands } = mounted(
      {
        cssVariablesResolver: () => ({ light: { "--probe-only-light": "5px" } }),
      },
      ["light", "dark"],
    );
    const [light, dark] = islands;
    const reader = (island: HTMLElement) => {
      const child = document.createElement("span");
      child.style.paddingLeft = "var(--probe-only-light, 9px)";
      island.append(child);
      return getComputedStyle(child).paddingLeft;
    };
    expect(reader(light), "light").toBe("5px");
    expect(reader(dark), "dark").toBe("9px");
  },
);

test(
  "the resolver receives the theme merged over the provider around it",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const seen: unknown[] = [];
    const host = document.createElement("div");
    host.id = "resolved";
    document.body.append(host);
    hosts.push(host);
    disposals.push(
      render(
        () =>
          createComponent(OsechiProvider, {
            theme: { primaryColor: "red" },
            get children() {
              return createComponent(OsechiProvider, {
                theme: { defaultRadius: "xs" },
                cssVariablesResolver: (theme) => {
                  seen.push(theme);
                  return {};
                },
              });
            },
          }),
        host,
      ),
    );
    flush();
    expect(seen[0]).toMatchObject({ primaryColor: "red", defaultRadius: "xs" });
  },
);

test(
  "entries that are no custom property or whose value cannot be written are left out, the rest are written",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = mounted({
      cssVariablesResolver: () => ({
        variables: {
          "--probe-kept": "3px",
          "no-dashes": "1px",
          "--probe-closing": "1px;}body{display:none",
          "--probe-blank": " ",
        },
      }),
    });
    expect(read(host, "--probe-kept")).toBe("3px");
    expect(read(host, "--probe-closing")).toBe("");
    expect(read(host, "--probe-blank")).toBe("");
    expect(getComputedStyle(document.body).display).not.toBe("none");
    expect(warn).toHaveBeenCalledTimes(3);
  },
);

test(
  "a group that is no record writes nothing, and the warning names the group or the entry left out",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = mounted({
      cssVariablesResolver: () =>
        ({ variables: ["--probe-list: 1px"], light: "x", dark: { "no-dashes": "1px" } }) as never,
    });
    expect(read(host, "--probe-list")).toBe("");
    expect(warn.mock.calls).toEqual([
      [expect.stringContaining("gave variables that is no record of custom properties")],
      [expect.stringContaining("gave light that is no record of custom properties")],
      [expect.stringContaining('gave dark "no-dashes": "1px", which is no custom property')],
    ]);
  },
);

test(
  "a resolver that returns nothing writes nothing and does not warn",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mounted({ cssVariablesResolver: () => undefined });
    expect(document.querySelector('style[data-osechi-rules="theme"]')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  },
);

test(
  "withCssVariables={false} writes none of it",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const { host } = mounted({
      withCssVariables: false,
      cssVariablesResolver: () => ({ variables: { "--probe-off": "4px" } }),
    });
    expect(read(host, "--probe-off")).toBe("");
  },
);

test(
  "the sheet is one <style> with the nonce, outside every layer at no specificity",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    mounted({
      getStyleNonce: () => "resolver-nonce",
      cssVariablesResolver: () => ({ variables: { "--probe-sheet": "6px" } }),
    });
    const sheet = document.querySelector<HTMLStyleElement>('style[data-osechi-rules="theme"]');
    expect(sheet?.nonce).toBe("resolver-nonce");
    expect(sheet?.textContent).toContain("--probe-sheet:6px");
    expect(document.querySelectorAll('style[data-osechi-rules="theme"]')).toHaveLength(1);
    expect(sheet?.textContent).toContain(
      "@scope (#resolved){:where(:scope,[data-osechi-color-scheme]){--probe-sheet:6px;}}",
    );
    expect(sheet?.textContent).not.toContain("@layer");
    expect(sheet?.textContent).not.toMatch(/(^|\})#resolved/);
  },
);

test(
  "a quoted value that holds a line break is left out and does not take the entries after it",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = mounted({
      cssVariablesResolver: () => ({
        variables: { "--probe-broken": "'a\nb'", "--probe-after": "8px" },
        light: { "--probe-light-after": "9px" },
      }),
    });
    expect(read(host, "--probe-after")).toBe("8px");
    expect(read(host, "--probe-light-after")).toBe("9px");
    expect(read(host, "--probe-broken")).toBe("");
    expect(warn).toHaveBeenCalledTimes(1);
  },
);

test(
  "a value for one scheme, or a different value for each, computes with no space around it",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const { islands } = mounted(
      {
        cssVariablesResolver: () => ({
          light: { "--probe-one": "5px", "--probe-two": "red" },
          dark: { "--probe-two": "blue" },
        }),
      },
      ["light", "dark"],
    );
    const [light, dark] = islands;
    const raw = (element: Element, name: string) =>
      getComputedStyle(element).getPropertyValue(name);
    expect(raw(light, "--probe-one")).toBe("5px");
    expect(raw(light, "--probe-two")).toBe("red");
    expect(raw(dark, "--probe-two")).toBe("blue");
  },
);

test(
  "a scheme toggle or a hiding property of the library is left out, and the island keeps the values it has with no resolver",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const kept = ["--osechic-in-dark", "--osechic-in-light", "--sx-light-hidden"];
    const before = mounted({}, ["light"]);
    const expected = kept.map((name) => read(before.islands[0], name));
    for (const dispose of disposals.splice(0)) dispose();
    for (const host of hosts.splice(0)) host.remove();
    const { islands } = mounted(
      {
        cssVariablesResolver: () => ({
          variables: {
            ...Object.fromEntries(kept.map((name) => [name, "x"])),
            "--probe-kept": "1px",
          },
        }),
      },
      ["light"],
    );
    expect(
      kept.map((name) => read(islands[0], name)),
      "kept names",
    ).toEqual(expected);
    expect(read(islands[0], "--probe-kept")).toBe("1px");
    expect(warn).toHaveBeenCalledTimes(kept.length);
  },
);

test(
  "the sheet is written again when a signal the resolver reads changes",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const [gap, setGap] = createSignal("3px");
    const { host } = mounted({
      cssVariablesResolver: () => ({ variables: { "--probe-live": gap() } }),
    });
    expect(read(host, "--probe-live")).toBe("3px");
    setGap("11px");
    flush();
    expect(read(host, "--probe-live")).toBe("11px");
  },
);

test(
  "an unquoted url( that holds a quote or a bracket is left out and does not take the entries after it",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const broken = ['url(a"b)")', "url(x'y)')", 'URL( a"b)")', "url(a(b))"];
    const { host } = mounted({
      cssVariablesResolver: () => ({
        variables: {
          ...Object.fromEntries(broken.map((value, index) => [`--probe-url-${index}`, value])),
          "--probe-url-after": "8px",
          "--probe-url-quoted": 'url("a.png")',
        },
      }),
    });
    expect(read(host, "--probe-url-after")).toBe("8px");
    expect(read(host, "--probe-url-quoted")).toBe('url("a.png")');
    for (const index of broken.keys()) expect(read(host, `--probe-url-${index}`)).toBe("");
    expect(warn).toHaveBeenCalledTimes(broken.length);
  },
);

test(
  "a value is written whole when every string, url( and bracket in it closes as the browser reads them, and is left out otherwise",
  { tags: ["rule:css-variables-resolver"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const written = ["'a'", "url(x)", "URL(x)", "url(a[b)", 'myurl(a"b)")', '#url(a"b)")'];
    const refused = [
      '"a\\"b"',
      "u\\72l(x)",
      "a/*b*/c",
      "'a",
      '"a;b"',
      "'a}b'",
      "url(a b)",
      "url(a\u0001b)",
    ];
    const entries = [...written, ...refused].map((value, index) => [
      `--probe-token-${index}`,
      value,
    ]);
    const { host } = mounted({
      cssVariablesResolver: () => ({
        variables: { ...Object.fromEntries(entries), "--probe-token-after": "8px" },
      }),
    });
    const inline = document.createElement("div");
    document.body.append(inline);
    hosts.push(inline);
    for (const [name, value] of entries) inline.style.setProperty(name, value);
    expect(read(host, "--probe-token-after")).toBe("8px");
    expect(entries.map(([name]) => read(host, name))).toEqual([
      ...written.map((_, index) => read(inline, `--probe-token-${index}`)),
      ...refused.map(() => ""),
    ]);
    expect(written.map((_, index) => read(inline, `--probe-token-${index}`))).not.toContain("");
    expect(warn).toHaveBeenCalledTimes(refused.length);
  },
);
