import { render } from "@solidjs/web";
import axe from "axe-core";
import { createSignal, createStore, flush } from "solid-js";
import { afterEach, beforeAll, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { commands, page, userEvent } from "vite-plus/test/browser";
import { copiedLabel, copyFailedLabel, copyLabel, resetLabel } from "#/src/code-view.tsx";
import { Configurator, groupsAttribute, PreviewOf, schemeLabel } from "#/src/Configurator.tsx";
import { argSpecsOf } from "#/src/element.ts";
import { customChoice, customSuffix, shadeSuffix } from "#/src/controls.tsx";
import { kindOf } from "#/src/kind-of.ts";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";
import {
  controlRoles,
  controlsOf,
  type Mounted,
  mountConfigurator,
  openEveryGroup,
} from "#/tests/support/mount.tsx";
import { wcag2AAndAATags } from "../../../tests/support/browser-gates.ts";
import { colorContrastRule } from "../../../tests/support/contrast-exceptions.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import type {} from "../../../tests/support/collect-garbage.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const mounted: Mounted[] = [];
let gate: SolidDiagnosticsGate | undefined;

beforeAll(linkLibraryStylesheets);

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

const testsBetweenCollections = 10;
let testsRun = 0;

afterEach(async () => {
  for (const { dispose } of mounted.splice(0)) dispose();
  expect(gate?.finishDescribed() ?? []).toEqual([]);
  testsRun += 1;
  if (testsRun % testsBetweenCollections === 0) await commands.collectGarbage();
});

async function overflowingRegionsBecomeTabStops(): Promise<void> {
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  await frame();
  await frame();
}

function mount(
  name: string,
  scheme?: "light" | "dark",
  onChange?: (name: string, value: unknown) => void,
  given?: Readonly<Record<string, unknown>>,
): HTMLElement {
  const made = mountConfigurator(name, scheme, onChange, given);
  mounted.push(made);
  return made.host;
}

function code(host: HTMLElement): string {
  return host.querySelector("pre")?.textContent ?? "";
}

type CopyLabels = { status: string; button: string };

function watchCopyLabels(host: HTMLElement, copy: HTMLElement | undefined): () => CopyLabels[] {
  const seen: CopyLabels[] = [];
  const observer = new MutationObserver(() => {
    seen.push({
      status: host.querySelector('[role="status"]')?.textContent ?? "",
      button: copy?.textContent ?? "",
    });
  });
  observer.observe(host, { subtree: true, childList: true, characterData: true });
  onTestFinished(() => observer.disconnect());
  return () => seen;
}

function preview(host: HTMLElement): Element {
  const found = page.elementLocator(host).getByRole("group", { name: "Preview", exact: true });
  return found.element();
}

test("the configurator is given components to check", () => {
  expect(configuredComponents.length).toBeGreaterThan(0);
});

test.for(configuredComponents)(
  "for %s, a part with a fixed position stays inside the preview, where it cannot cover the controls",
  (name) => {
    const box = preview(mount(name));
    const { left, top, right, bottom } = box.getBoundingClientRect();
    const outside = [...box.querySelectorAll("*")]
      .filter((part) => getComputedStyle(part).position === "fixed")
      .map((part) => part.getBoundingClientRect())
      .filter((part) => part.width > 0 && part.height > 0)
      .filter(
        (part) => part.left < left || part.top < top || part.right > right || part.bottom > bottom,
      );
    expect(outside, `Give the box in the scene of ${name} contain: "paint".`).toEqual([]);
  },
);

test.for(configuredComponents)(
  "for %s, the configurator has one control for each prop that has one, named exactly after the prop, once every group is open, and none for a prop the controls give none",
  (name) => {
    const host = mount(name);
    openEveryGroup(host);
    const shown = preview(host);
    const controls = controlsOf(host).filter(
      ({ role, element }) => controlRoles.has(role) && !shown.contains(element),
    );
    const problems = inputOf(name).props.flatMap((spec) => {
      const count = controls.filter((control) => control.name === spec.name).length;
      const expected = kindOf(spec).kind === "fixed" ? 0 : 1;
      return count === expected
        ? []
        : [`${name}'s ${spec.name}: ${count} controls named after it, not ${expected}`];
    });

    expect(problems).toEqual([]);
  },
);

test.for(configuredComponents)(
  "for %s, no two of the configurator's controls share an accessible name, and each control beside a prop's own is named after that prop",
  (name) => {
    const host = mount(name);
    openEveryGroup(host);
    const input = inputOf(name);
    const props = new Set([...input.props, ...argSpecsOf(input)].map((spec) => spec.name));
    const shown = preview(host);
    const controls = controlsOf(host).filter(
      ({ role, element }) => role !== "radio" && !shown.contains(element),
    );
    const names = controls.map((control) => control.name);
    const repeated = names.filter((named, at) => names.indexOf(named) !== at);
    const strays = controls
      .filter(
        ({ name: named }) =>
          ![...props].some((prop) => named === prop || named.startsWith(`${prop} `)),
      )
      .map(({ name: named }) => named);
    const problems = [
      ...repeated.map((named) => `${name}: two controls are named ${JSON.stringify(named)}`),
      ...strays
        .filter((named) => ![copyLabel, copiedLabel, resetLabel, schemeLabel].includes(named))
        .map((named) => `${name}: a control named ${JSON.stringify(named)} names no prop`),
    ];

    expect(problems).toEqual([]);
  },
);

test.for(configuredComponents)(
  "for %s, no layer the preview positions out of the flow reaches beyond the preview's box, so an overlay covers the preview and not the page around it",
  (name) => {
    const fills = inputOf(name).props.some((prop) => prop.name === "fixed");
    const problems = (fills ? [{}, { fixed: true }] : [{}]).flatMap((given) => {
      const shown = preview(mount(name, undefined, undefined, given));
      const box = shown.getBoundingClientRect();
      return [...shown.querySelectorAll("*")]
        .filter((element) => ["absolute", "fixed"].includes(getComputedStyle(element).position))
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            (rect.left < box.left - 1 ||
              rect.top < box.top - 1 ||
              rect.right > box.right + 1 ||
              rect.bottom > box.bottom + 1)
          );
        })
        .map(
          () => `${name} ${JSON.stringify(given)}: a positioned layer reaches beyond the preview`,
        );
    });

    expect(problems).toEqual([]);
  },
);

const outlineOf = (element: Element, pseudo?: string) => {
  const { content, outlineStyle, outlineWidth } = getComputedStyle(element, pseudo);
  if (pseudo !== undefined && content === "none") return "none";
  return `${outlineStyle} ${outlineWidth}`;
};

test.for(configuredComponents)(
  "for %s, every part of the library that the preview makes a tab stop shows the library's focus ring when the keyboard focuses it",
  async (name) => {
    const shown = preview(mount(name));
    await overflowingRegionsBecomeTabStops();
    const problems = [...shown.querySelectorAll<HTMLElement>('[class*="osechi-"]')]
      .filter((element) => element.tabIndex >= 0 && element.checkVisibility())
      .flatMap((element) => {
        element.focus({ focusVisible: true });
        if (document.activeElement !== element) return [];
        const around = element.parentElement ?? element;
        return [outlineOf(element), outlineOf(around, "::after")].includes("solid 2px")
          ? []
          : [
              `${name}: ${element.className} takes focus from the keyboard and draws "${outlineOf(element)}", the browser's own outline or none. Give it, or the ::after of the part around it, the outline of focusRing in packages/core/src/focus-ring.stylex.ts, so that a user sees where the focus is as on every other part.`,
            ];
      });

    expect(problems).toEqual([]);
  },
);

test("a scale's slider says the step it is on, not its position, moves the code to that step, and shows its free field only on its custom step", async () => {
  const host = mount("Button");
  const slider = page.elementLocator(host).getByRole("slider", { name: "size", exact: true });

  expect(slider.element().getAttribute("aria-valuetext")).toBe("default");
  await userEvent.click(slider);
  slider.element().focus();
  const freeField = () =>
    page
      .elementLocator(host)
      .getByRole("textbox", { name: `size ${customSuffix}`, exact: true })
      .elements();
  expect(freeField()).toEqual([]);
  await userEvent.keyboard("{End}");
  flush();
  expect(slider.element().getAttribute("aria-valuetext")).toBe(customChoice);
  expect(freeField()).toHaveLength(1);
  await userEvent.keyboard("{ArrowLeft}");
  flush();

  expect(slider.element().getAttribute("aria-valuetext")).toBe("compact-xs");
  expect(freeField()).toEqual([]);
  expect(code(host)).toContain('size="compact-xs"');
  await userEvent.keyboard("{Home}");
  flush();
  expect(slider.element().getAttribute("aria-valuetext")).toBe("default");
  expect(code(host)).not.toContain("size=");
  await userEvent.keyboard("{ArrowRight}");
  flush();
  expect(slider.element().getAttribute("aria-valuetext")).toBe("xs");
  expect(code(host)).toContain('size="xs"');
});

test("the colour's swatches are one radio group with the chosen one checked, and a colour outside them checks custom and shows its value", async () => {
  const host = mount("Button");
  const within = page.elementLocator(host).getByRole("group", { name: "color", exact: true });
  const radios = () => within.getByRole("radio").elements() as HTMLInputElement[];
  const checked = () =>
    radios()
      .filter(({ checked: on }) => on)
      .map(({ value }) => value);

  expect(new Set(radios().map(({ name }) => name)).size).toBe(1);
  expect(checked()).toEqual(["default"]);
  await userEvent.click(within.getByRole("radio", { name: "red", exact: true }));
  flush();
  expect(checked()).toEqual(["red"]);
  expect(code(host)).toContain('color="red"');

  await userEvent.selectOptions(
    page.elementLocator(host).getByRole("combobox", { name: `color ${shadeSuffix}`, exact: true }),
    "7",
  );
  flush();
  expect(checked()).toEqual(["red"]);
  expect(code(host)).toContain('color="red.7"');

  await userEvent.click(within.getByRole("radio", { name: customChoice, exact: true }));
  flush();
  const field = page
    .elementLocator(host)
    .getByRole("textbox", { name: `color ${customSuffix}`, exact: true });
  await userEvent.fill(field, "#7a3cff");
  await userEvent.keyboard("{Enter}");
  flush();
  expect(checked()).toEqual([customChoice]);
  expect((field.element() as HTMLInputElement).value).toBe("#7a3cff");
  expect(code(host)).toContain('color="#7a3cff"');
});

function tabStopsFrom(start: HTMLElement, count: number): Promise<Element[]> {
  start.focus();
  return (async () => {
    const stops: Element[] = [];
    for (let at = 0; at < count; at += 1) {
      await userEvent.tab();
      if (document.activeElement !== null) stops.push(document.activeElement);
    }
    return stops;
  })();
}

test("each control is one tab stop and nothing else takes one between them: the swatches, the radios of a closed union and the slider each take one, and Tab goes from one prop's control to the next", async () => {
  const host = mount("Button");
  const color = page.elementLocator(host).getByRole("group", { name: "color", exact: true });
  const first = color.getByRole("radio").elements()[0] as HTMLElement;
  first.focus();
  const stops = await tabStopsFrom(first, 4);
  const inColor = stops.filter((stop) => color.element().contains(stop));

  const names = controlsOf(host);
  const nameOf = (stop: Element) => names.find(({ element }) => element === stop)?.name;

  expect(inColor).toEqual([]);
  expect(stops.map(nameOf)).toEqual(["variant", "justify", "size", "radius"]);

  const tabs = mount("Tabs");
  const orientation = page
    .elementLocator(tabs)
    .getByRole("group", { name: "orientation", exact: true });
  const radio = orientation.getByRole("radio").elements()[0] as HTMLElement;
  const fromOrientation = await tabStopsFrom(radio, 2);
  expect(fromOrientation.filter((stop) => orientation.element().contains(stop))).toEqual([]);
});

test("by the keyboard alone, Space flips a switch, arrows move a closed union's radios and the swatches, arrows, Home and End move a slider, typing fills a text field, and Enter opens a group and copies the code, and each change reaches the preview and the code", async () => {
  const host = mount("Button");
  const within = page.elementLocator(host);
  const button = () => preview(host).querySelector("button");

  const autoContrast = within.getByRole("switch", { name: "autoContrast", exact: true });
  (autoContrast.element() as HTMLElement).focus();
  await userEvent.keyboard(" ");
  flush();
  expect(code(host)).toContain("autoContrast");

  const red = within.getByRole("radio", { name: "red", exact: true });
  (red.element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowRight}");
  flush();
  expect(code(host)).toContain('color="pink"');
  expect(button()?.className).toContain("pink");

  const size = within.getByRole("slider", { name: "size", exact: true });
  (size.element() as HTMLElement).focus();
  await userEvent.keyboard("{End}{ArrowLeft}");
  flush();
  expect(code(host)).toContain('size="compact-xs"');
  const short = button()?.getBoundingClientRect().height ?? 0;
  await userEvent.keyboard("{ArrowLeft}");
  flush();
  expect(code(host)).toContain('size="compact-xl"');
  expect(button()?.getBoundingClientRect().height ?? 0).toBeGreaterThan(short);

  const children = within.getByRole("textbox", { name: "children", exact: true });
  const childrenField = children.element() as HTMLInputElement;
  childrenField.focus();
  childrenField.select();
  await userEvent.keyboard("Send{Enter}");
  flush();
  expect(code(host)).toContain(">Send</Button>");
  expect(button()?.textContent).toBe("Send");

  const group = host.querySelector<HTMLElement>(`[${groupsAttribute}] [data-accordion-control]`);
  group?.focus();
  await userEvent.keyboard("{Enter}");
  flush();
  expect(group?.getAttribute("aria-expanded")).toBe("true");
  const panel = document.getElementById(group?.getAttribute("aria-controls") ?? "");
  await userEvent.tab();
  expect(panel?.contains(document.activeElement)).toBe(true);

  const tabs = mount("Tabs");
  const vertical = page
    .elementLocator(tabs)
    .getByRole("radio", { name: "horizontal", exact: true });
  (vertical.element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowRight}");
  flush();
  expect(code(tabs)).toContain('orientation="vertical"');
  expect(preview(tabs).querySelector('[role="tablist"]')?.getAttribute("aria-orientation")).toBe(
    "vertical",
  );

  const copy = [...host.querySelectorAll("button")].find(
    (candidate) => candidate.textContent === copyLabel,
  );
  const copied: string[] = [];
  const writes = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockImplementation(async (text) => void copied.push(text));
  const shown = watchCopyLabels(host, copy);
  copy?.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => shown()).toContainEqual({ status: copiedLabel, button: copiedLabel });
  expect(copied).toEqual([code(host)]);
  writes.mockImplementation(() => Promise.reject(new Error("refused")));
  copy?.click();
  await expect.poll(() => shown().map(({ status }) => status)).toContain(copyFailedLabel);
  writes.mockRestore();
});

test("the preview's scheme switch sets the scheme on the preview alone, never on the page", async () => {
  const host = mount("Button");
  const before = document.documentElement.getAttribute("data-osechi-color-scheme");
  await userEvent.click(
    page
      .elementLocator(host)
      .getByRole("group", { name: schemeLabel, exact: true })
      .getByRole("radio", { name: "dark scheme", exact: true }),
  );
  flush();

  expect(preview(host).getAttribute("data-osechi-color-scheme")).toBe("dark");
  expect(document.documentElement.getAttribute("data-osechi-color-scheme")).toBe(before);
  expect(getComputedStyle(preview(host)).colorScheme).toBe("dark");
});

for (const scheme of ["light", "dark"] as const) {
  for (const name of configuredComponents) {
    test(`axe finds no violation of WCAG 2 A or AA in the configurator of ${name}, every group open, in the ${scheme} scheme`, async () => {
      axe.configure({ rules: [colorContrastRule] });
      try {
        const host = mount(name, scheme);
        openEveryGroup(host);
        await overflowingRegionsBecomeTabStops();
        const { violations } = await axe.run(host, {
          runOnly: { type: "tag", values: wcag2AAndAATags },
        });
        expect(
          violations.map(
            ({ id, nodes }) => `${id} at ${nodes.map(({ target }) => target.join(" ")).join(", ")}`,
          ),
        ).toEqual([]);
      } finally {
        axe.reset();
      }
    });
  }
}

test("emptying a text field gives the prop the empty string, never an unset that a binding would read as a reset, and typing after it reaches the code", async () => {
  const given: [string, unknown][] = [];
  const host = mount("Button", undefined, (name, value) => given.push([name, value]));
  const field = page.elementLocator(host).getByRole("textbox", { name: "children", exact: true });
  const fieldElement = field.element() as HTMLInputElement;
  fieldElement.focus();
  fieldElement.select();
  await userEvent.keyboard("{Backspace}");
  flush();

  expect(given.at(-1)).toEqual(["children", ""]);
  expect(given.some(([, value]) => value === undefined)).toBe(false);
  expect(code(host)).toContain("<Button />");
  await userEvent.keyboard("Go");
  flush();
  expect(code(host)).toContain(">Go</Button>");
});

test("an arg the stories start with that no prop declares, such as a text input's label and placeholder, reaches the preview and the code, and its control changes both", async () => {
  const host = mount("TextInput");
  const field = () => preview(host).querySelector("input");

  expect(field()?.getAttribute("aria-label")).toBe("Email");
  expect(field()?.getAttribute("placeholder")).toBe("you@example.com");
  expect(code(host)).toContain('placeholder="you@example.com"');
  await userEvent.fill(
    page.elementLocator(host).getByRole("textbox", { name: "placeholder", exact: true }),
    "name@example.com",
  );
  flush();
  expect(field()?.getAttribute("placeholder")).toBe("name@example.com");
  expect(code(host)).toContain('placeholder="name@example.com"');
});

test("a closed union that can be unset shows default checked while it is, and choosing default again unsets it in the code", async () => {
  const host = mount("Tabs");
  const orientation = page
    .elementLocator(host)
    .getByRole("group", { name: "orientation", exact: true });
  const checked = () =>
    (orientation.getByRole("radio").elements() as HTMLInputElement[])
      .filter(({ checked: on }) => on)
      .map(({ value }) => value);

  expect(checked()).toEqual(["default"]);
  await userEvent.click(orientation.getByRole("radio", { name: "horizontal", exact: true }));
  flush();
  expect(code(host)).toContain('orientation="horizontal"');
  await userEvent.click(orientation.getByRole("radio", { name: "default", exact: true }));
  flush();
  expect(checked()).toEqual(["default"]);
  expect(code(host)).not.toContain("orientation=");
});

test("every control is described by its prop's type and description, which its label shows as a tooltip, with no button of its own", () => {
  const host = mount("Button");
  const variant = page.elementLocator(host).getByRole("combobox", { name: "variant", exact: true });
  const described = variant.element().getAttribute("aria-describedby") ?? "";
  const about = host.querySelector(`[id="${described}"]`)?.textContent ?? "";
  const spec = inputOf("Button").props.find(({ name }) => name === "variant");

  expect(about).toContain(spec?.type ?? "?");
  expect(host.querySelector(`label[for="${variant.element().id}"]`)?.getAttribute("title")).toBe(
    about,
  );
  expect(controlsOf(host).filter(({ name }) => name.startsWith("About "))).toEqual([]);
});

test("each colour choice is one mark, the radio drawn as the swatch, its choice shown by a ring, and the configurator's own native controls and group headers take the --osechi-font-family token", async () => {
  const host = mount("Button");
  const red = page.elementLocator(host).getByRole("radio", { name: "red", exact: true });
  const swatch = red.element() as HTMLInputElement;
  const style = getComputedStyle(swatch);
  const unchosenShadow = style.boxShadow;

  expect(style.appearance).toBe("none");
  expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  expect(swatch.labels?.length ?? 0).toBe(0);
  await userEvent.click(red);
  flush();
  expect(getComputedStyle(swatch).boxShadow).not.toBe(unchosenShadow);
  const previewed = preview(host);
  const ownControls = [...host.querySelectorAll("select, input[type=text], button")].filter(
    (control) => !previewed.contains(control),
  );
  expect(
    ownControls.filter((control) =>
      control.matches(`[${groupsAttribute}] [data-accordion-control]`),
    ),
  ).not.toEqual([]);
  const probe = document.createElement("span");
  probe.style.fontFamily = "var(--osechi-font-family)";
  host.append(probe);
  const tokenFont = getComputedStyle(probe).fontFamily;
  probe.remove();
  expect(tokenFont).not.toBe(getComputedStyle(host).fontFamily);
  for (const control of ownControls) {
    expect(getComputedStyle(control).fontFamily).toBe(tokenFont);
  }
  const unquoted = (family: string) => family.replaceAll('"', "").trim();
  for (const code of host.querySelectorAll("pre, textarea")) {
    expect(unquoted(getComputedStyle(code).fontFamily)).toBe(
      getComputedStyle(document.documentElement)
        .getPropertyValue("--osechi-font-family-monospace")
        .replaceAll('"', "")
        .trim(),
    );
  }
});

test("the scheme switch's choices are named apart from the colour's, so dark names one radio", () => {
  const host = mount("Button");
  const named = (name: string) =>
    page.elementLocator(host).getByRole("radio", { name, exact: true }).elements();

  expect(named("dark")).toHaveLength(1);
  expect(named("dark scheme")).toHaveLength(1);
});

test("Copy says it failed where the page has no clipboard, and Copied gives way to Copy code again", async () => {
  const host = mount("Button");
  const copy = () =>
    [...host.querySelectorAll("button")].find(
      (button) => button.textContent === copyLabel || button.textContent === copiedLabel,
    );
  const status = () => host.querySelector('[role="status"]')?.textContent;
  const clipboard = Object.getOwnPropertyDescriptor(Navigator.prototype, "clipboard");
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
  try {
    copy()?.click();
    await expect.poll(status).toBe(copyFailedLabel);
  } finally {
    Reflect.deleteProperty(navigator, "clipboard");
    if (clipboard !== undefined) Object.defineProperty(Navigator.prototype, "clipboard", clipboard);
  }
  const writes = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
  copy()?.click();
  await expect.poll(() => copy()?.textContent).toBe(copiedLabel);
  await expect.poll(() => copy()?.textContent, { timeout: 5000 }).toBe(copyLabel);
  expect(status()).toBe("");
  writes.mockRestore();
});

test("Reset drops a custom colour the reader chose but has not typed, and is offered while any value differs from the start, a text one included", async () => {
  const host = mount("Button");
  const within = page.elementLocator(host);
  const reset = () =>
    [...host.querySelectorAll("button")].find((b) => b.textContent === resetLabel);

  expect(reset()?.disabled).toBe(true);
  await userEvent.click(within.getByRole("radio", { name: customChoice, exact: true }));
  await userEvent.fill(within.getByRole("textbox", { name: "children", exact: true }), "Go");
  flush();
  expect(reset()?.disabled).toBe(false);
  reset()?.click();
  flush();
  const checked = (within.getByRole("radio").elements() as HTMLInputElement[])
    .filter(({ checked: on, name }) => on && name !== "")
    .map(({ value }) => value);
  expect(checked).toContain("default");
  expect(checked).not.toContain(customChoice);
});

test("a free field gives its value as it is typed, a number field keeps only what it takes and shows the default, and a JSON field's error follows its text", async () => {
  const host = mount("Grid");
  const within = page.elementLocator(host);
  const columns = within.getByRole("spinbutton", { name: "columns", exact: true });
  const spec = inputOf("Grid").props.find(({ name }) => name === "columns");

  expect((columns.element() as HTMLInputElement).value).toBe(String(spec?.defaultValue ?? ""));
  await userEvent.fill(columns, "8");
  flush();
  expect(code(host)).toContain("columns={8}");

  const button = mount("Button");
  const size = page.elementLocator(button).getByRole("slider", { name: "size", exact: true });
  (size.element() as HTMLElement).focus();
  await userEvent.keyboard("{End}");
  flush();
  const free = page
    .elementLocator(button)
    .getByRole("textbox", { name: `size ${customSuffix}`, exact: true });
  (free.element() as HTMLElement).focus();
  await userEvent.keyboard("3rem");
  flush();
  expect(code(button)).toContain('size="3rem"');

  const breakpoints = within.getByRole("textbox", { name: "breakpoints", exact: true });
  await userEvent.fill(breakpoints, "{");
  flush();
  expect(breakpoints.element().getAttribute("aria-invalid")).toBe("true");
  await userEvent.fill(breakpoints, '{"xs":"20em"}');
  flush();
  expect(breakpoints.element().getAttribute("aria-invalid")).toBeNull();
});

test(
  "a field for an element's props takes what the element takes, and says what it does not take",
  { tags: ["rule:configurator-draws-prop-control"] },
  async () => {
    const host = mount("Input");
    openEveryGroup(host);
    const area = page
      .elementLocator(host)
      .getByRole("textbox", { name: "rightSectionProps", exact: true })
      .element();
    const write = async (text: string) => {
      await userEvent.fill(area, text);
      flush();
      const about = area.getAttribute("aria-describedby")?.split(" ") ?? [];
      return {
        invalid: area.getAttribute("aria-invalid"),
        says: about.map((id) => document.getElementById(id)?.textContent).at(-1),
      };
    };

    expect(await write('{"title":"User name"}')).toMatchObject({ invalid: null });
    expect(code(host)).toContain('rightSectionProps={{ title: "User name" }}');
    expect(await write("[]")).toEqual({ invalid: "true", says: "Write a JSON object." });
    expect(await write('{"root":{}}')).toEqual({
      invalid: "true",
      says: 'This prop takes no "root".',
    });
    expect(code(host)).toContain('rightSectionProps={{ title: "User name" }}');
  },
);

test.for(configuredComponents)("%s's groups come in one order", (name) => {
  const order = ["Styles API", "Style props", "Visibility", "Element"];
  const host = mount(name);
  const labels = [...host.querySelectorAll(`[${groupsAttribute}] [data-accordion-control]`)].map(
    (control) => (control.textContent ?? "").replace(/ \(\d+\)$/, ""),
  );
  const known = labels.filter((label) => order.includes(label));
  const sorted = [...known].sort((one, other) => order.indexOf(one) - order.indexOf(other));

  expect(known.join(), `${name}: ${labels.join(", ")}`).toBe(sorted.join());
});

test("dismissing an opened Modal turns opened off and typing its label does not reopen it", async () => {
  const host = mount("Modal");
  openEveryGroup(host);
  const within = page.elementLocator(host);
  const opened = within.getByRole("switch", { name: "opened", exact: true });
  const label = within.getByRole("textbox", { name: "label", exact: true });
  const dialog = () => document.querySelector("[role=dialog]");
  const shown = () => dialog()?.matches(":popover-open") ?? false;

  const toggle = opened.element() as HTMLInputElement;
  await userEvent.click(opened);
  flush();
  await expect.poll(shown).toBe(true);
  expect(toggle.checked).toBe(true);

  await userEvent.keyboard("{Escape}");
  flush();
  await expect.poll(shown).toBe(false);
  expect(toggle.checked).toBe(false);
  expect(code(host)).toContain("opened={false}");

  await userEvent.fill(label, "Account");
  flush();
  expect(shown()).toBe(false);
  expect(code(host)).toContain('label="Account"');
});

test("PreviewOf tracks each prop independently so changing label updates the dialog in place and does not show a hidden one again", async () => {
  const input = inputOf("Modal");
  const [label, setLabel] = createSignal("Settings");
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <PreviewOf
        input={input}
        element={{
          name: "Modal",
          from: "@osechi/core",
          props: [
            ["label", label()],
            ["keepMounted", true],
            ["opened", true],
          ],
        }}
      />
    ),
    host,
  );
  mounted.push({
    host,
    dispose: () => {
      dispose();
      host.remove();
    },
  });
  flush();
  const shown = () => document.querySelector("[role=dialog]")?.matches(":popover-open") ?? false;
  await expect.poll(shown).toBe(true);
  const dialog = document.querySelector<HTMLElement>("[role=dialog]");
  dialog?.hidePopover();
  await expect.poll(shown).toBe(false);

  setLabel("Preferences");
  flush();
  expect(shown()).toBe(false);
  expect(dialog?.textContent).toContain("Preferences");
});

const statusOf = (host: HTMLElement) =>
  host.querySelector('section[aria-label="Code"]')?.textContent ?? "";
const resetOf = (host: HTMLElement) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent === resetLabel);

test.for(configuredComponents)("%s starts with 0 changed and Reset disabled", (name) => {
  const host = mount(name);
  expect(statusOf(host), name).toContain("0 changed");
  expect(resetOf(host)?.disabled, name).toBe(true);
});

test("editing any control or arg updates the changed count and Reset together, and returning to the default clears both", async () => {
  const inputHost = mount("TextInput");
  const placeholder = page
    .elementLocator(inputHost)
    .getByRole("textbox", { name: "placeholder", exact: true });
  await userEvent.fill(placeholder, "name@example.com");
  flush();
  expect(statusOf(inputHost)).toContain("1 changed");
  expect(resetOf(inputHost)?.disabled).toBe(false);
  resetOf(inputHost)?.click();
  flush();
  expect(statusOf(inputHost)).toContain("0 changed");
  expect(resetOf(inputHost)?.disabled).toBe(true);

  const buttonHost = mount("Button");
  const variant = page
    .elementLocator(buttonHost)
    .getByRole("combobox", { name: "variant", exact: true });
  await userEvent.selectOptions(variant, "outline");
  flush();
  expect(statusOf(buttonHost)).toContain("1 changed");
  expect(resetOf(buttonHost)?.disabled).toBe(false);
  await userEvent.selectOptions(variant, "filled");
  flush();
  expect(statusOf(buttonHost)).toContain("0 changed");
  expect(resetOf(buttonHost)?.disabled).toBe(true);
});

test("in a narrow 220px container, the Props panel shrinks without clipping its controls and the code scrolls horizontally instead of breaking tags", () => {
  const host = mount("Button");
  host.style.width = "220px";
  const box = host.querySelector('section[aria-label="Button configurator"]');
  const propsPanel = host.querySelector('section[aria-label="Props"]');
  const pre = host.querySelector("pre");
  if (box === null || propsPanel === null || pre === null) {
    throw new Error("Missing configurator sections.");
  }
  const boxRect = box.getBoundingClientRect();
  const propsRect = propsPanel.getBoundingClientRect();
  expect(propsRect.right).toBeLessThanOrEqual(boxRect.right + 1);
  for (const field of propsPanel.querySelectorAll("select, input[type=text], input[type=range]")) {
    const rect = field.getBoundingClientRect();
    if (rect.width > 0) expect(rect.right).toBeLessThanOrEqual(boxRect.right + 1);
  }
  const preStyle = getComputedStyle(pre);
  expect(preStyle.whiteSpace).toBe("pre");
  expect(preStyle.overflowX).toBe("auto");
});

test(
  "FreeField stays mounted across palette/step prefixes, decimal/negative typing, and clearing to empty, and color default/custom labels select their radios",
  { tags: ["rule:component-exports-configurator"] },
  async () => {
    const host = mount("Button");
    const within = page.elementLocator(host);
    const colorGroup = within.getByRole("group", { name: "color", exact: true });
    const customLabel = [...colorGroup.element().querySelectorAll("label")].find(
      (label) => label.textContent === customChoice,
    );
    expect(customLabel).toBeDefined();
    await userEvent.click(customLabel as HTMLElement);
    flush();
    const colorField = within.getByRole("textbox", { name: `color ${customSuffix}`, exact: true });
    (colorField.element() as HTMLInputElement).focus();
    await userEvent.keyboard("darkred");
    flush();
    expect((colorField.element() as HTMLInputElement).value).toBe("darkred");
    expect(code(host)).toContain('color="darkred"');

    (colorField.element() as HTMLInputElement).select();
    await userEvent.keyboard("{Backspace}");
    flush();
    expect(
      within.getByRole("textbox", { name: `color ${customSuffix}`, exact: true }).elements(),
    ).toHaveLength(1);
    await userEvent.keyboard("#00aa00");
    flush();
    expect(code(host)).toContain('color="#00aa00"');

    const defaultLabel = [...colorGroup.element().querySelectorAll("label")].find(
      (label) => label.textContent === "default",
    );
    expect(defaultLabel).toBeDefined();
    await userEvent.click(defaultLabel as HTMLElement);
    flush();
    expect(code(host)).not.toContain("color=");

    const size = within.getByRole("slider", { name: "size", exact: true });
    (size.element() as HTMLElement).focus();
    await userEvent.keyboard("{End}");
    flush();
    const sizeField = within.getByRole("textbox", { name: `size ${customSuffix}`, exact: true });
    (sizeField.element() as HTMLInputElement).focus();
    await userEvent.keyboard("small");
    flush();
    expect((sizeField.element() as HTMLInputElement).value).toBe("small");
    expect(code(host)).toContain('size="small"');

    (sizeField.element() as HTMLInputElement).select();
    await userEvent.keyboard("{Backspace}1.05rem");
    flush();
    expect((sizeField.element() as HTMLInputElement).value).toBe("1.05rem");
    expect(code(host)).toContain('size="1.05rem"');

    (sizeField.element() as HTMLInputElement).select();
    await userEvent.keyboard("{Backspace}-0.5rem");
    flush();
    expect((sizeField.element() as HTMLInputElement).value).toBe("-0.5rem");
    expect(code(host)).toContain('size="-0.5rem"');
  },
);

test("a number field stays empty when cleared after editing, accepts negative and decimal input, ignores non-numeric input, and restores its default on Reset", async () => {
  const host = mount("Grid");
  const within = page.elementLocator(host);
  const columns = within.getByRole("spinbutton", { name: "columns", exact: true });
  const input = columns.element() as HTMLInputElement;
  const reset = () =>
    [...host.querySelectorAll("button")].find((button) => button.textContent === resetLabel);

  await userEvent.fill(columns, "8");
  flush();
  expect(code(host)).toContain("columns={8}");

  input.focus();
  input.select();
  await userEvent.keyboard("{Backspace}");
  flush();
  expect(input.value).toBe("");
  await userEvent.keyboard("6");
  flush();
  expect(input.value).toBe("6");
  expect(code(host)).toContain("columns={6}");

  reset()?.click();
  flush();
  expect(input.value).toBe("12");

  input.focus();
  input.select();
  await userEvent.keyboard("{Backspace}abc");
  flush();
  expect(code(host)).not.toContain("columns={NaN}");
  input.blur();
  flush();
  expect(input.value).toBe("12");

  const colHost = mount("GridCol");
  const orderInput = page
    .elementLocator(colHost)
    .getByRole("spinbutton", { name: "order", exact: true })
    .element() as HTMLInputElement;
  orderInput.focus();
  await userEvent.keyboard("-1");
  flush();
  expect(code(colHost)).toContain("order={-1}");
  orderInput.select();
  await userEvent.keyboard("{Backspace}1.5");
  flush();
  expect(code(colHost)).toContain("order={1.5}");
});

test("a required text prop left blank keeps its first value in the preview and the code, and its field stays empty", async () => {
  const host = mount("AccordionItem");
  const field = page.elementLocator(host).getByRole("textbox", { name: "value", exact: true });

  await userEvent.clear(field);
  flush();

  expect((field.element() as HTMLInputElement).value).toBe("");
  expect(code(host)).toContain('value="returns"');
  expect(
    page
      .elementLocator(preview(host))
      .getByRole("button", { name: "Shipping", exact: true })
      .query(),
  ).not.toBeNull();

  await userEvent.fill(field, "care");
  flush();
  expect(code(host)).toContain('value="care"');
});

test("JsonControl clears invalid JSON and aria-invalid on Reset and preserves formatted whitespace while typing valid JSON", async () => {
  const host = mount("Grid");
  const within = page.elementLocator(host);
  const columns = within.getByRole("spinbutton", { name: "columns", exact: true });
  const breakpoints = within.getByRole("textbox", { name: "breakpoints", exact: true });
  const textarea = breakpoints.element() as HTMLTextAreaElement;
  const reset = () =>
    [...host.querySelectorAll("button")].find((button) => button.textContent === resetLabel);

  await userEvent.fill(columns, "8");
  await userEvent.fill(breakpoints, "{");
  flush();
  expect(textarea.getAttribute("aria-invalid")).toBe("true");

  reset()?.click();
  flush();
  expect(textarea.value).toBe("");
  expect(textarea.getAttribute("aria-invalid")).toBeNull();

  textarea.focus();
  await userEvent.keyboard('{{"xs": "20em"}');
  flush();
  expect(textarea.value).toBe('{"xs": "20em"}');
  expect(textarea.getAttribute("aria-invalid")).toBeNull();
  expect(code(host)).toContain('breakpoints={{ xs: "20em" }}');
});

test("external updates to a previously emitted value during the same focus session are not masked as echoes", async () => {
  const mountControlled = (name: (typeof configuredComponents)[number]) => {
    const input = inputOf(name);
    const [values, setValues] = createStore<Record<string, unknown>>({ ...input.initial });
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Configurator
          input={input}
          values={values}
          onChange={(prop, value) => {
            setValues((draft) => {
              if (value === undefined) delete draft[prop];
              else draft[prop] = value;
            });
          }}
          onReset={() => {
            setValues((draft) => {
              for (const key of Object.keys(draft)) delete draft[key];
              Object.assign(draft, input.initial);
            });
          }}
        />
      ),
      host,
    );
    mounted.push({
      host,
      dispose: () => {
        dispose();
        host.remove();
      },
    });
    return { host, setValues };
  };

  const text = mountControlled("TextInput");
  const placeholderInput = page
    .elementLocator(text.host)
    .getByRole("textbox", { name: "placeholder", exact: true })
    .element() as HTMLInputElement;
  placeholderInput.focus();
  placeholderInput.select();
  await userEvent.keyboard("a");
  await userEvent.keyboard("b");
  await userEvent.keyboard("c");
  flush();
  expect(placeholderInput.value).toBe("abc");
  text.setValues((draft) => {
    draft.placeholder = "a";
  });
  flush();
  expect(placeholderInput.value).toBe("a");

  const color = mountControlled("Button");
  await userEvent.click(
    page
      .elementLocator(color.host)
      .getByRole("group", { name: "color", exact: true })
      .getByRole("radio", { name: customChoice, exact: true }),
  );
  const customInput = page
    .elementLocator(color.host)
    .getByRole("textbox", { name: `color ${customSuffix}`, exact: true })
    .element() as HTMLInputElement;
  customInput.focus();
  await userEvent.keyboard("#111");
  await userEvent.keyboard("2");
  flush();
  expect(customInput.value).toBe("#1112");
  color.setValues((draft) => {
    draft.color = "#111";
  });
  flush();
  expect(customInput.value).toBe("#111");

  const grid = mountControlled("Grid");
  const jsonArea = page
    .elementLocator(grid.host)
    .getByRole("textbox", { name: "breakpoints", exact: true })
    .element() as HTMLTextAreaElement;
  jsonArea.focus();
  await userEvent.keyboard('{{"xs": "10em"}');
  flush();
  jsonArea.select();
  await userEvent.keyboard('{{"xs": "20em"}');
  flush();
  expect(jsonArea.value).toBe('{"xs": "20em"}');
  grid.setValues((draft) => {
    draft.breakpoints = { xs: "10em" };
  });
  flush();
  expect(jsonArea.value).toBe('{"xs":"10em"}');
});

test("changing Tabs defaultValue remounts the preview so the new initial tab shows, while other prop edits keep the chosen tab and focus behaviour", async () => {
  const host = mount("Tabs");
  const within = page.elementLocator(host);
  const panel = () => preview(host).querySelector('[role="tabpanel"]:not([hidden])')?.textContent;

  expect(panel()).toBe("Inbox panel");
  const draftsTab = () =>
    [...preview(host).querySelectorAll('[role="tab"]')].find((tab) => tab.textContent === "Drafts");
  await userEvent.click(draftsTab() as HTMLElement);
  flush();
  expect(panel()).toBe("Drafts panel");

  const orientation = within.getByRole("group", { name: "orientation", exact: true });
  await userEvent.click(orientation.getByRole("radio", { name: "horizontal", exact: true }));
  flush();
  expect(panel()).toBe("Drafts panel");

  const defaultValue = within.getByRole("textbox", { name: "defaultValue", exact: true });
  await userEvent.fill(defaultValue, "drafts");
  flush();
  expect(panel()).toBe("Drafts panel");
  await userEvent.fill(defaultValue, "inbox");
  flush();
  expect(panel()).toBe("Inbox panel");
  expect(code(host)).toContain('defaultValue="inbox"');
});

test("changing DirectionProvider initialDirection remounts the preview so it starts from the chosen direction", async () => {
  const host = mount("DirectionProvider");
  const shown = () => preview(host).querySelector("output")?.textContent;
  const choose = (direction: string) =>
    userEvent.click(
      page
        .elementLocator(host)
        .getByRole("group", { name: "initialDirection", exact: true })
        .getByRole("radio", { name: direction, exact: true }),
    );

  expect(shown()).toBe("ltr");
  await choose("rtl");
  flush();
  expect(shown()).toBe("rtl");
  expect(code(host)).toContain('initialDirection="rtl"');
  await choose("ltr");
  flush();
  expect(shown()).toBe("ltr");
});

test("a theme edited in the OsechiProvider configurator reaches the Button under the demo's wrapper through the token, and neither the text beside it nor the page, and the printed code carries the wrapper's selector", async () => {
  const host = mount("OsechiProvider");
  const within = page.elementLocator(host);
  const probe = document.createElement("div");
  probe.textContent = "Page text";
  host.append(probe);
  const pageFontBefore = getComputedStyle(probe).fontFamily;
  const withText = (text: string) =>
    [...preview(host).querySelectorAll("*")].find((element) => element.textContent === text);
  const textFontBefore = getComputedStyle(withText("Inside the provider") as Element).fontFamily;
  const rootTokenBefore = getComputedStyle(document.documentElement).getPropertyValue(
    "--osechi-font-family",
  );

  expect(code(host)).toContain('cssVariablesSelector="[data-osechi-provider-demo]"');
  const theme = within.getByRole("textbox", { name: "theme", exact: true });
  await userEvent.fill(theme, '{"fontFamily":"Georgia, serif"}');
  flush();

  const button = withText("A button inside the provider");
  const text = withText("Inside the provider");
  expect(button).toBeDefined();
  expect(text).toBeDefined();
  expect(getComputedStyle(button as Element).fontFamily).toContain("Georgia");
  expect(getComputedStyle(text as Element).fontFamily).toBe(textFontBefore);
  expect(getComputedStyle(probe).fontFamily).toBe(pageFontBefore);
  expect(getComputedStyle(document.documentElement).getPropertyValue("--osechi-font-family")).toBe(
    rootTokenBefore,
  );
  probe.remove();
});

test("the layout configurators show child elements in the preview and the copied code, and changing cols rearranges them", async () => {
  const host = mount("SimpleGrid");
  const within = page.elementLocator(host);
  const cells = () =>
    [...preview(host).querySelectorAll("*")].filter(
      (element) => element.textContent === "One" || element.textContent === "Four",
    );

  expect(cells().length).toBeGreaterThanOrEqual(2);
  expect(code(host)).toContain("<Box>One</Box>");
  const one = cells().find((element) => element.textContent === "One");
  const four = cells().find((element) => element.textContent === "Four");
  expect(one).toBeDefined();
  expect(four).toBeDefined();
  const rowOf = (element: Element) => element.getBoundingClientRect().top;
  expect(rowOf(one as Element)).not.toBe(rowOf(four as Element));

  const cols = within.getByRole("spinbutton", { name: "cols", exact: true });
  await userEvent.fill(cols, "4");
  flush();
  expect(code(host)).toContain("cols={4}");
  expect(rowOf(one as Element)).toBe(rowOf(four as Element));
  for (const text of ["First", "Second"]) {
    expect(preview(mount("Flex")).textContent).toContain(text);
    expect(preview(mount("Group")).textContent).toContain(text);
    expect(preview(mount("Stack")).textContent).toContain(text);
  }
});

test("Reset is offered for a custom colour chosen but not typed, and for JSON that does not parse, with no other prop changed", async () => {
  const host = mount("Button");
  const within = page.elementLocator(host);
  const reset = () =>
    [...host.querySelectorAll("button")].find((button) => button.textContent === resetLabel);

  expect(reset()?.disabled).toBe(true);
  await userEvent.click(
    within.getByRole("group", { name: "color", exact: true }).getByRole("radio", {
      name: customChoice,
      exact: true,
    }),
  );
  flush();
  expect(reset()?.disabled).toBe(false);
  expect(host.querySelector('section[aria-label="Code"]')?.textContent).toContain("0 changed");
  reset()?.click();
  flush();
  expect(reset()?.disabled).toBe(true);
  const chosen = (within.getByRole("radio").elements() as HTMLInputElement[])
    .filter(({ checked: on, name }) => on && name !== "")
    .map(({ value }) => value);
  expect(chosen).not.toContain(customChoice);

  const grid = mount("Grid");
  const breakpoints = page
    .elementLocator(grid)
    .getByRole("textbox", { name: "breakpoints", exact: true });
  const gridReset = () =>
    [...grid.querySelectorAll("button")].find((button) => button.textContent === resetLabel);
  expect(gridReset()?.disabled).toBe(true);
  await userEvent.fill(breakpoints, "{");
  flush();
  expect(breakpoints.element().getAttribute("aria-invalid")).toBe("true");
  expect(gridReset()?.disabled).toBe(false);
  gridReset()?.click();
  flush();
  expect((breakpoints.element() as HTMLTextAreaElement).value).toBe("");
  expect(gridReset()?.disabled).toBe(true);
});

test("editing a Tabs.Tab value keeps the open panel visible and the renamed tab paired, in the preview and the code", async () => {
  const host = mount("TabsTab");
  const within = page.elementLocator(host);
  const panel = () => preview(host).querySelector('[role="tabpanel"]:not([hidden])')?.textContent;
  const tab = (name: string) =>
    [...preview(host).querySelectorAll('[role="tab"]')].find((tab) => tab.textContent === name);

  expect(panel()).toBe("Profile panel");

  const value = within.getByRole("textbox", { name: "value", exact: true });
  await userEvent.fill(value, "billing");
  flush();
  expect(code(host)).toContain('value="billing"');
  expect(panel()).toBe("Profile panel");

  await userEvent.click(tab("Security") as HTMLElement);
  flush();
  expect(panel()).toBe("Security panel");

  await userEvent.fill(value, "profile");
  flush();
  expect(panel()).toBe("Security panel");

  await userEvent.click(tab("Profile") as HTMLElement);
  flush();
  expect(panel()).toBe("Profile panel");
  const visible = [...preview(host).querySelectorAll('[role="tabpanel"]:not([hidden])')];
  expect(visible).toHaveLength(1);
});

test("editing a Tabs.Panel value keeps the open panel visible and the renamed panel paired, without duplicating the other tab", async () => {
  const host = mount("TabsPanel");
  const within = page.elementLocator(host);
  const panel = () => preview(host).querySelector('[role="tabpanel"]:not([hidden])')?.textContent;
  const tab = (name: string) =>
    [...preview(host).querySelectorAll('[role="tab"]')].find((tab) => tab.textContent === name);

  expect(panel()).toBe("Profile panel");
  await userEvent.click(tab("Security") as HTMLElement);
  flush();
  expect(panel()).toBe("Security panel");

  const value = within.getByRole("textbox", { name: "value", exact: true });
  await userEvent.fill(value, "billing");
  flush();
  expect(code(host)).toContain('value="billing"');
  expect(panel()).toBe("Security panel");

  await userEvent.click(tab("Profile") as HTMLElement);
  flush();
  expect(panel()).toBe("Profile panel");

  await userEvent.fill(value, "security");
  flush();
  expect(panel()).toBe("Profile panel");

  await userEvent.click(tab("Security") as HTMLElement);
  flush();
  expect(panel()).toBe("Security panel");
  const visible = [...preview(host).querySelectorAll('[role="tabpanel"]:not([hidden])')];
  expect(visible).toHaveLength(1);
});

test.for([
  { name: "TabsTab", initial: "security" },
  { name: "TabsPanel", initial: "profile" },
])(
  "a $name whose value field is blank keeps its first value in the preview and the code",
  async ({ name, initial }) => {
    const host = mount(name);
    const field = page.elementLocator(host).getByRole("textbox", { name: "value", exact: true });
    const tabs = () =>
      [...preview(host).querySelectorAll('[role="tab"]')].map((tab) => tab.textContent);

    for (const blank of ["", " "]) {
      await userEvent.fill(field, blank);
      flush();
      expect(field).toHaveValue(blank);
      expect(code(host)).toContain(`value="${initial}"`);
      expect(tabs()).toEqual(["Profile", "Security"]);
    }

    await userEvent.fill(field, "billing");
    flush();
    expect(code(host)).toContain('value="billing"');
    expect(tabs()).toEqual(["Profile", "Security"]);
  },
);

test.for([
  [true, true],
  [false, false],
])(
  "an Overlay's scene gives it a child, so with center %s the child is vertically in the middle of the box: %s, and the printed code holds it",
  ([center, centred]) => {
    const host = mount("Overlay", undefined, undefined, { center });
    const child = [...preview(host).querySelectorAll("*")].find(
      (element) => element.children.length === 0 && element.textContent === "Over the box",
    );
    const box = child?.parentElement?.getBoundingClientRect();
    const at = child?.getBoundingClientRect();
    const middleOf = (rect: DOMRect | undefined) => (rect?.top ?? 0) + (rect?.height ?? 0) / 2;

    expect(code(host)).toContain("Over the box");
    expect(box).toBeDefined();
    expect(at).toBeDefined();
    expect(Math.abs(middleOf(at) - middleOf(box)) < 2).toBe(centred);
  },
);
