import axe from "axe-core";
import { flush } from "solid-js";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { copiedLabel, copyFailedLabel, copyLabel, resetLabel } from "#/src/code-view.tsx";
import { schemeLabel } from "#/src/Configurator.tsx";
import { argSpecsOf } from "#/src/element.ts";
import { customColor, customSuffix, shadeSuffix } from "#/src/controls.tsx";
import { kindOf } from "#/src/kind-of.ts";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";
import {
  controlRoles,
  controlsOf,
  type Mounted,
  linkTheLibraryStylesheet,
  mountConfigurator,
  openEveryGroup,
} from "#/tests/support/mount.tsx";
import { wcag2AAndAATags } from "../../../tests/support/browser-gates.ts";
import { colorContrastRule } from "../../../tests/support/contrast-exceptions.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const everyComponentTimeout = 120_000;
const mounted: Mounted[] = [];
let gate: SolidDiagnosticsGate | undefined;

beforeAll(linkTheLibraryStylesheet);

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const { dispose } of mounted.splice(0)) dispose();
  expect(gate?.finishDescribed() ?? []).toEqual([]);
});

function mount(
  name: string,
  scheme?: "light" | "dark",
  onChange?: (name: string, value: unknown) => void,
): HTMLElement {
  const made = mountConfigurator(name, scheme, onChange);
  mounted.push(made);
  return made.host;
}

function code(host: HTMLElement): string {
  return host.querySelector("pre")?.textContent ?? "";
}

function preview(host: HTMLElement): Element {
  const found = page.elementLocator(host).getByRole("group", { name: "Preview", exact: true });
  return found.element();
}

test(
  "for every component the library exports, the configurator has one control for each prop that has one, named exactly after the prop, once every group is open, and none for a prop the controls give none",
  () => {
    const problems = configuredComponents.flatMap((name) => {
      const host = mount(name);
      openEveryGroup(host);
      const shown = preview(host);
      const controls = controlsOf(host).filter(
        ({ role, element }) => controlRoles.has(role) && !shown.contains(element),
      );
      const found = inputOf(name).props.flatMap((spec) => {
        const count = controls.filter((control) => control.name === spec.name).length;
        const expected = kindOf(spec).kind === "fixed" ? 0 : 1;
        return count === expected
          ? []
          : [`${name}'s ${spec.name}: ${count} controls named after it, not ${expected}`];
      });
      return found;
    });

    expect(configuredComponents.length).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  },
  everyComponentTimeout,
);

test(
  "for every component, no two of the configurator's controls share an accessible name, and each control beside a prop's own is named after that prop",
  () => {
    const problems = configuredComponents.flatMap((name) => {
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
            ![...props].some(
              (prop) => named === prop || named.startsWith(`${prop} `) || named === `About ${prop}`,
            ),
        )
        .map(({ name: named }) => named);
      return [
        ...repeated.map((named) => `${name}: two controls are named ${JSON.stringify(named)}`),
        ...strays
          .filter((named) => ![copyLabel, copiedLabel, resetLabel, schemeLabel].includes(named))
          .map((named) => `${name}: a control named ${JSON.stringify(named)} names no prop`),
      ];
    });

    expect(problems).toEqual([]);
  },
  everyComponentTimeout,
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
  expect(slider.element().getAttribute("aria-valuetext")).toBe(customColor);
  expect(freeField()).toHaveLength(1);
  await userEvent.keyboard("{ArrowLeft}");
  flush();

  expect(slider.element().getAttribute("aria-valuetext")).toBe("xl");
  expect(freeField()).toEqual([]);
  expect(code(host)).toContain('size="xl"');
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

  await userEvent.click(within.getByRole("radio", { name: customColor, exact: true }));
  flush();
  const field = page
    .elementLocator(host)
    .getByRole("textbox", { name: `color ${customSuffix}`, exact: true });
  await userEvent.fill(field, "#7a3cff");
  await userEvent.keyboard("{Enter}");
  flush();
  expect(checked()).toEqual([customColor]);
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

test("each control is one tab stop: the swatches, the radios of a closed union and the slider each take one, and a reader reaches every control of the first set by Tab alone", async () => {
  const host = mount("Button");
  const color = page.elementLocator(host).getByRole("group", { name: "color", exact: true });
  const first = color.getByRole("radio").elements()[0] as HTMLElement;
  first.focus();
  const stops = await tabStopsFrom(first, 4);
  const inColor = stops.filter((stop) => color.element().contains(stop));

  expect(inColor).toEqual([]);
  expect(
    stops.map(
      (stop) => stop.getAttribute("aria-label") ?? stop.getAttribute("role") ?? stop.tagName,
    ),
  ).toContain("About color");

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
  expect(code(host)).toContain('size="xl"');
  const tall = button()?.getBoundingClientRect().height ?? 0;
  await userEvent.keyboard("{ArrowLeft}");
  flush();
  expect(code(host)).toContain('size="lg"');
  expect(button()?.getBoundingClientRect().height ?? 0).toBeLessThan(tall);

  const children = within.getByRole("textbox", { name: "children", exact: true });
  (children.element() as HTMLElement).focus();
  await userEvent.keyboard("{Control>}a{/Control}Send{Enter}");
  flush();
  expect(code(host)).toContain(">Send</Button>");
  expect(button()?.textContent).toBe("Send");

  const summary = host.querySelector("summary");
  summary?.focus();
  await userEvent.keyboard("{Enter}");
  flush();
  expect(host.querySelector("details")?.open).toBe(true);
  await userEvent.tab();
  expect(host.querySelector("details")?.contains(document.activeElement)).toBe(true);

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
  copy?.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => host.querySelector('[role="status"]')?.textContent).toBe(copiedLabel);
  expect(copied).toEqual([code(host)]);
  expect(copy?.textContent).toBe(copiedLabel);
  writes.mockImplementation(() => Promise.reject(new Error("refused")));
  copy?.click();
  await expect.poll(() => host.querySelector('[role="status"]')?.textContent).toBe(copyFailedLabel);
  writes.mockRestore();
});

test("the preview's scheme switch sets the scheme on the preview alone, never on the page", async () => {
  const host = mount("Button");
  const before = document.documentElement.getAttribute("data-color-scheme");
  await userEvent.click(
    page
      .elementLocator(host)
      .getByRole("group", { name: schemeLabel, exact: true })
      .getByRole("radio", { name: "dark", exact: true }),
  );
  flush();

  expect(preview(host).getAttribute("data-color-scheme")).toBe("dark");
  expect(document.documentElement.getAttribute("data-color-scheme")).toBe(before);
  expect(getComputedStyle(preview(host)).colorScheme).toBe("dark");
});

for (const scheme of ["light", "dark"] as const) {
  test(
    `axe finds no violation of WCAG 2 A or AA in any component's configurator, every group open, in the ${scheme} scheme`,
    async () => {
      const problems: string[] = [];
      axe.configure({ rules: [colorContrastRule] });
      for (const name of configuredComponents) {
        const host = mount(name, scheme);
        openEveryGroup(host);
        const { violations } = await axe.run(host, {
          runOnly: { type: "tag", values: wcag2AAndAATags },
        });
        problems.push(
          ...violations.map(
            ({ id, nodes }) =>
              `${name}: ${id} at ${nodes.map(({ target }) => target.join(" ")).join(", ")}`,
          ),
        );
      }
      axe.reset();
      expect(problems).toEqual([]);
    },
    everyComponentTimeout,
  );
}

test("emptying a text field gives the prop the empty string, never an unset that a binding would read as a reset, and typing after it reaches the code", async () => {
  const given: [string, unknown][] = [];
  const host = mount("Button", undefined, (name, value) => given.push([name, value]));
  const field = page.elementLocator(host).getByRole("textbox", { name: "children", exact: true });
  (field.element() as HTMLElement).focus();
  await userEvent.keyboard("{Control>}a{/Control}{Backspace}");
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
