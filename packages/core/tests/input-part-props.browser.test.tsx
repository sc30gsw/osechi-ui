import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { labelledInputComponents } from "#/tests/fixtures.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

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
