import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  fixtures,
  inputComponents,
  labelledInputComponents,
  neededToRender,
} from "#/tests/fixtures.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = await builtLibraries<LibraryExports>();

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

test.each(labelledInputComponents)(
  "a change of what %s's part props give changes each part in place, and makes no part and no element given to it again",
  (name) => {
    const Field: (props: Library.TextInputProps) => JSX.Element = Reflect.get(library, name);
    const [title, setTitle] = createSignal("before");
    const made: string[] = [];
    const element = (words: string) => {
      made.push(words);
      return <b>{words}</b>;
    };
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Field
          {...neededToRender(name)}
          label={element("Mail")}
          description={element("Helps")}
          error={element("Wrong")}
          leftSection={element("L")}
          rightSection={element("R")}
          labelProps={{ title: title() }}
          descriptionProps={{ title: title() }}
          errorProps={{ title: title() }}
          leftSectionProps={{ title: title() }}
          rightSectionProps={{ title: title() }}
          wrapperProps={{ title: title() }}
        />
      ),
      host,
    );
    flush();
    const before = [...host.querySelectorAll("*")];
    const titled = () => host.querySelectorAll(`[title="${title()}"]`).length;
    expect(titled(), "the parts given the title").toBe(6);

    setTitle("after");
    flush();

    expect(titled(), "the parts given the new title").toBe(6);
    expect([...host.querySelectorAll("*")], "the same elements").toEqual(before);
    expect(made.toSorted(), "each made once").toEqual(["Helps", "L", "Mail", "R", "Wrong"]);
    dispose();
    host.remove();
  },
);

test.each(inputComponents)(
  "%s gives its root to rootRef and to the ref in wrapperProps once each, however often the root's attributes change",
  (name) => {
    const Field: (props: Library.TextInputProps) => JSX.Element = Reflect.get(library, name);
    const { carrier } = fixtures[name as keyof typeof fixtures];
    const Around: (props: { readonly children: JSX.Element }) => JSX.Element =
      carrier === undefined
        ? (props) => <>{props.children}</>
        : Reflect.get(Object(library), carrier);
    const [error, setError] = createSignal(false);
    const [title, setTitle] = createSignal("before");
    const given: [string, Element][] = [];
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Around>
          <Field
            {...neededToRender(name)}
            error={error()}
            rootRef={(element) => given.push(["rootRef", element])}
            wrapperProps={{
              title: title(),
              ref: (element) => given.push(["wrapperProps", element]),
            }}
          />
        </Around>
      ),
      host,
    );
    flush();
    const root = host.firstElementChild as HTMLElement;
    const marked = () => [root.title, root.hasAttribute("data-error")];
    expect(marked(), "the root at first").toEqual(["before", false]);

    setError(true);
    flush();
    expect(marked(), "with the error").toEqual(["before", true]);
    setError(false);
    flush();
    setTitle("after");
    flush();
    expect(marked(), "with the new title").toEqual(["after", false]);

    expect(given.map(([to]) => to).toSorted(), "one call each").toEqual([
      "rootRef",
      "wrapperProps",
    ]);
    expect(
      given.every(([, element]) => element === root),
      "both take the root",
    ).toBe(true);
    dispose();
    host.remove();
  },
);
