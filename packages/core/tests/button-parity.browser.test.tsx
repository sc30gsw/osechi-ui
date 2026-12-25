import { createComponent, type JSX, render } from "@solidjs/web";
import * as fc from "fast-check";
import type { Component } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { casesDrawn, plainCases, type Placement } from "#/tests/button-cases.ts";
import { loadingButtonComponents } from "#/tests/fixtures.ts";
import {
  type Activation,
  type ExpectedActivation,
  expectedActivation,
  expectedFocusable,
  expectedRoot,
  judgedAttributes,
  type RenderedRootKind,
  type RootKind,
  type ButtonCase,
} from "#/tests/button-oracle.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const library = (await import("#/dist/index.js")) as typeof Library;
const buttons = loadingButtonComponents.map(
  (name) => [name, library[name as "Button"] as Component<Record<string, unknown>>] as const,
);

const label = "Action";
const activations: readonly Activation[] = ["click", "Enter", "Space"];

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function Custom(props: JSX.HTMLAttributes<HTMLElement>) {
  return <section {...props} />;
}

const renderRoots: Readonly<
  Record<RenderedRootKind, (root: Record<string, unknown>) => JSX.Element>
> = {
  a: (root) => <a {...root} />,
  button: (root) => <button {...root} />,
};

function componentOf(kind: RootKind): string | typeof Custom {
  return kind === "custom" ? Custom : kind;
}

type Seen = { clicks: number; submits: number; resets: number };

function attributesOf(element: Element): Record<string, string> {
  return Object.fromEntries(
    element
      .getAttributeNames()
      .filter((name) => judgedAttributes.some((judged) => judged === name))
      .map((name) => [name, element.getAttribute(name) ?? ""]),
  );
}

function mount(
  Button: Component<Record<string, unknown>>,
  given: ButtonCase,
  handlesClicks: boolean,
  placement: Placement,
) {
  const seen: Seen = { clicks: 0, submits: 0, resets: 0 };
  const host = document.createElement("div");
  document.body.append(host);
  const props = {
    ...(placement === "props" ? given.attributes : { attributes: { root: given.attributes } }),
    disabled: given.disabled,
    loading: given.loading,
    component: componentOf(given.component),
    ...(given.renderRoot === undefined ? {} : { renderRoot: renderRoots[given.renderRoot] }),
    ...(handlesClicks ? { onClick: () => (seen.clicks += 1) } : {}),
    children: label,
  };
  const dispose = render(
    () => (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          seen.submits += 1;
        }}
        onReset={() => (seen.resets += 1)}
      >
        {createComponent(Button, props)}
      </form>
    ),
    host,
  );
  const root = host.querySelector("form")?.firstElementChild;
  if (!(root instanceof HTMLElement)) throw new Error("The component rendered no root element");
  return {
    root,
    seen,
    close: () => {
      dispose();
      host.remove();
    },
  };
}

async function activate(root: HTMLElement, activation: Activation): Promise<void> {
  if (activation === "click") {
    root.click();
    return;
  }
  root.focus();
  await userEvent.keyboard(activation === "Enter" ? "{Enter}" : " ");
}

test.for(buttons)(
  "for generated props, the root of %s has the attributes, the focus and the activation the reference gives for them",
  { tags: ["rule:button-root-matches-oracle"] },
  async ([, Button], context) => {
    const warnings = vi.spyOn(console, "warn");
    const errors = vi.spyOn(console, "error");
    try {
      await assertProperty(
        context,
        fc.property(casesDrawn, async ({ given, handlesClicks, placement }) => {
          const expected = expectedRoot(given);
          for (const activation of activations) {
            const { root, seen, close } = mount(Button, given, handlesClicks, placement);
            try {
              expect(root.localName, "root tag").toBe(expected.tag);
              expect(attributesOf(root), "root attributes").toEqual(expected.attributes);
              expect(root.textContent, "children").toBe(label);
              root.focus();
              expect(document.activeElement === root, "focusable").toBe(
                expectedFocusable(expected),
              );
              root.blur();
              await activate(root, activation);
              expect({ activation, ...seen }).toEqual({
                activation,
                ...expectedActivation(given, expected, activation, handlesClicks),
              } satisfies ExpectedActivation & { activation: Activation });
            } finally {
              close();
            }
          }
        }),
        { numRuns: 60, examples: plainCases },
      );
      expect(warnings.mock.calls, "console warnings").toEqual([]);
      expect(errors.mock.calls, "console errors").toEqual([]);
    } finally {
      warnings.mockRestore();
      errors.mockRestore();
    }
  },
);

test.for(buttons)(
  "a click on %s whose default an ancestor already prevented still reaches the consumer's handler",
  ([, Button]) => {
    const host = document.createElement("div");
    document.body.append(host);
    host.addEventListener("click", (event) => event.preventDefault());
    let clicks = 0;
    const dispose = render(
      () =>
        createComponent(Button, {
          onClick: () => (clicks += 1),
          children: label,
        }),
      host,
    );
    try {
      host.querySelector("button")?.click();

      expect(clicks).toBe(1);
    } finally {
      dispose();
      host.remove();
    }
  },
);
