import { createComponent, type JSX, render } from "@solidjs/web";
import fc from "fast-check";
import type { Component } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import {
  type Activation,
  type ExpectedActivation,
  expectedActivation,
  expectedFocusable,
  expectedRoot,
  formTypes,
  judgedAttributes,
  type GivenValue,
  type RenderedRootKind,
  renderedRootKinds,
  type RootKind,
  rootKinds,
  type ButtonCase,
} from "#/tests/button-oracle.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const library = (await import("#/dist/index.js")) as typeof Library;
const Button = library.Button as Component<Record<string, unknown>>;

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

const word = fc.stringMatching(/^[a-z]{1,6}$/);

const sometimes = <T,>(arbitrary: fc.Arbitrary<T>) =>
  fc.option(arbitrary, { nil: undefined, freq: 1 });

const attributesDrawn: fc.Arbitrary<Record<string, GivenValue>> = fc
  .record({
    type: sometimes(fc.constantFrom(...formTypes)),
    href: sometimes(fc.constant("#button-parity")),
    id: sometimes(word),
    role: sometimes(fc.constantFrom("button", "link", "switch")),
    tabIndex: sometimes(fc.constantFrom(0, -1)),
    "data-slot": sometimes(word),
    "data-disabled": sometimes(fc.constant(true)),
    "data-state": sometimes(word),
    "aria-label": sometimes(word),
    "aria-disabled": sometimes(fc.constantFrom("true", "false")),
    "aria-pressed": sometimes(fc.constantFrom("true", "false")),
    "aria-busy": sometimes(fc.constantFrom("true", "false")),
  })
  .map((drawn) => {
    const given: Record<string, GivenValue> = {};
    for (const [key, value] of Object.entries(drawn)) {
      if (value !== undefined) given[key] = value;
    }
    return given;
  });

type Drawn = { readonly given: ButtonCase; readonly handlesClicks: boolean };

const casesDrawn: fc.Arbitrary<Drawn> = fc.record({
  given: fc.record({
    component: fc.constantFrom(...rootKinds),
    renderRoot: sometimes(fc.constantFrom(...renderedRootKinds)),
    disabled: fc.boolean(),
    loading: fc.boolean(),
    attributes: attributesDrawn,
  }),
  handlesClicks: fc.boolean(),
});

const plainCases: [Drawn][] = rootKinds.flatMap((component) =>
  [undefined, ...renderedRootKinds].map((renderRoot): [Drawn] => [
    {
      given: { component, renderRoot, disabled: false, loading: false, attributes: {} },
      handlesClicks: true,
    },
  ]),
);

type Seen = { clicks: number; submits: number; resets: number };

function attributesOf(element: Element): Record<string, string> {
  return Object.fromEntries(
    element
      .getAttributeNames()
      .filter((name) => judgedAttributes.some((judged) => judged === name))
      .map((name) => [name, element.getAttribute(name) ?? ""]),
  );
}

function mount(given: ButtonCase, handlesClicks: boolean) {
  const seen: Seen = { clicks: 0, submits: 0, resets: 0 };
  const host = document.createElement("div");
  document.body.append(host);
  const props = {
    ...given.attributes,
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
  if (!(root instanceof HTMLElement)) throw new Error("Button rendered no root element");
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

test("for generated props, the root's attributes, focus and activation are what the reference gives for them", async (context) => {
  const warnings = vi.spyOn(console, "warn");
  const errors = vi.spyOn(console, "error");
  try {
    await assertProperty(
      context,
      fc.asyncProperty(casesDrawn, async ({ given, handlesClicks }) => {
        const expected = expectedRoot(given);
        for (const activation of activations) {
          const { root, seen, close } = mount(given, handlesClicks);
          try {
            expect(root.localName, "root tag").toBe(expected.tag);
            expect(attributesOf(root), "root attributes").toEqual(expected.attributes);
            expect(root.textContent, "children").toBe(label);
            root.focus();
            expect(document.activeElement === root, "focusable").toBe(expectedFocusable(expected));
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
});
