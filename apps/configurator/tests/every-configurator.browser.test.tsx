import { expect, test } from "vite-plus/test";
import { copiedLabel, copyLabel, resetLabel } from "#/src/code-view.tsx";
import { groupsAttribute, schemeLabel } from "#/src/Configurator.tsx";
import { argSpecsOf } from "#/src/element.ts";
import { kindOf } from "#/src/kind-of.ts";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";
import { mountsOfEachTest } from "#/tests/support/each-test.ts";
import {
  controlRoles,
  controlsOf,
  openEveryGroup,
  overflowingRegionsBecomeTabStops,
  preview,
  resetOf,
  statusOf,
} from "#/tests/support/mount.tsx";
import { isReached } from "../../../tests/support/reached-components.ts";

const { mount } = mountsOfEachTest();
const playedComponents = configuredComponents.filter(isReached);

function groupsOutOfOrder(host: HTMLElement): string[] {
  const order = ["Styles API", "Style props", "Visibility", "Element"];
  const labels = [...host.querySelectorAll(`[${groupsAttribute}] [data-accordion-control]`)].map(
    (control) => (control.textContent ?? "").replace(/ \(\d+\)$/, ""),
  );
  const known = labels.filter((label) => order.includes(label));
  const sorted = [...known].sort((one, other) => order.indexOf(one) - order.indexOf(other));
  return known.join() === sorted.join() ? [] : labels;
}

function layersOutside(shown: Element): string[] {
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
    .map((element) => `${element.tagName} ${element.getAttribute("class") ?? ""}`);
}

function outlineOf(element: Element, pseudo?: string): string {
  const { content, outlineStyle, outlineWidth } = getComputedStyle(element, pseudo);
  if (pseudo !== undefined && content === "none") return "none";
  return `${outlineStyle} ${outlineWidth}`;
}

function tabStopsWithoutTheFocusRing(shown: Element): string[] {
  return [...shown.querySelectorAll<HTMLElement>('[class*="osechi-"]')]
    .filter((element) => element.tabIndex >= 0 && element.checkVisibility())
    .flatMap((element) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      const around = element.parentElement ?? element;
      const aroundAtRest = outlineOf(around);
      element.focus({ focusVisible: true });
      if (document.activeElement !== element) return [];
      const fieldBox = element.closest("[data-field-box]");
      for (const animation of (fieldBox ?? around).getAnimations({ subtree: true })) {
        if (animation instanceof CSSTransition) animation.finish();
      }
      const drawnFor = element.matches("input")
        ? element.nextElementSibling
        : element.matches('[role="treeitem"]')
          ? element.firstElementChild
          : null;
      return [
        outlineOf(element),
        outlineOf(element, "::before"),
        ...(aroundAtRest === "solid 2px" ? [] : [outlineOf(around)]),
        outlineOf(around, "::after"),
        ...(drawnFor === null ? [] : [outlineOf(drawnFor)]),
        ...(fieldBox === null ? [] : [outlineOf(fieldBox)]),
        ...(element.matches('[role="slider"]')
          ? [...element.children].map((thumb) => outlineOf(thumb, "::after"))
          : []),
      ].includes("solid 2px")
        ? []
        : [
            `${element.className} takes focus from the keyboard and draws "${outlineOf(element)}", the browser's own outline or none. Give it, its own ::before, the part around it or that part's ::after, the part right after an input, the element with data-field-box around the fields, the row of a treeitem, or the ::after of the thumb in a slider, the outline of focusRing in packages/core/src/focus-ring.stylex.ts, so that a user sees where the focus is as on every other part.`,
          ];
    });
}

test("the configurator is given components to check", () => {
  expect(configuredComponents.length).toBeGreaterThan(0);
});

test.for(playedComponents)(
  "the configurator of %s starts unchanged with its groups in one order, draws no layer beyond the preview and the library's focus ring on every tab stop in it, and with every group open has one control named exactly after each prop and no two with one name",
  async (name) => {
    const host = mount(name);
    const shown = preview(host);
    const input = inputOf(name);

    expect
      .soft(statusOf(host), "what the code says of a fresh configurator")
      .toContain("0 changed");
    expect.soft(resetOf(host)?.disabled, "Reset of a fresh configurator is disabled").toBe(true);
    expect.soft(groupsOutOfOrder(host), "groups out of their one order").toEqual([]);
    expect.soft(layersOutside(shown), "layers reaching beyond the preview").toEqual([]);
    await overflowingRegionsBecomeTabStops();
    expect.soft(tabStopsWithoutTheFocusRing(shown), "tab stops with no focus ring").toEqual([]);

    openEveryGroup(host);
    const controls = controlsOf(host).filter(({ element }) => !shown.contains(element));
    const wrongCounts = input.props.flatMap((spec) => {
      const count = controls.filter(
        (control) => controlRoles.has(control.role) && control.name === spec.name,
      ).length;
      const expected = kindOf(spec).kind === "fixed" ? 0 : 1;
      return count === expected ? [] : [`${spec.name}: ${count} controls, not ${expected}`];
    });
    expect
      .soft(wrongCounts, "props with too many or too few controls named after them")
      .toEqual([]);

    const props = [...input.props, ...argSpecsOf(input)].map((spec) => spec.name);
    const names = controls.filter(({ role }) => role !== "radio").map((control) => control.name);
    expect
      .soft(
        names.filter((named, at) => names.indexOf(named) !== at),
        "names that two controls share",
      )
      .toEqual([]);
    const strays = names
      .filter((named) => !props.some((prop) => named === prop || named.startsWith(`${prop} `)))
      .filter((named) => ![copyLabel, copiedLabel, resetLabel, schemeLabel].includes(named));
    expect.soft(strays, "controls whose name names no prop").toEqual([]);
  },
);

test.for(
  playedComponents.filter((name) => inputOf(name).props.some((prop) => prop.name === "fixed")),
)(
  "no layer of a fixed %s reaches beyond the preview, so an overlay covers only the preview",
  (name) => {
    expect(layersOutside(preview(mount(name, undefined, undefined, { fixed: true })))).toEqual([]);
  },
);
