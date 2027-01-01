import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { Input } from "#/dist/index.js";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

test("an Input with component select starts at the option of defaultValue, sends it in a form, keeps the choice of the user when the app changes the default, and goes back to the first default at a reset", () => {
  const [city, setCity] = createSignal("nara");
  const seen: Element[] = [];
  const form = document.createElement("form");
  document.body.append(form);
  const dispose = render(
    () => (
      <Input
        component="select"
        aria-label="City"
        name="city"
        defaultValue={city()}
        ref={(element: HTMLSelectElement) => seen.push(element)}
      >
        <option value="kobe">Kobe</option>
        <option value="nara">Nara</option>
        <option value="uji">Uji</option>
      </Input>
    ),
    form,
  );
  flush();
  const select = form.querySelector("select");
  const sent = () => new FormData(form).get("city");
  expect(sent(), "at first").toBe("nara");
  expect(seen, "the ref").toEqual([select]);
  expect(select?.getAttributeNames(), "no attribute of that name").not.toContain("defaultvalue");

  if (select !== null) select.value = "uji";
  setCity("kobe");
  flush();
  expect(sent(), "after the user's choice and another default").toBe("uji");
  form.reset();
  expect(sent(), "after a reset").toBe("nara");
  expect(seen, "the ref after the changes").toEqual([select]);
  dispose();
  form.remove();
});

test("a change of the value of an Input with component select calls its ref no second time", () => {
  const [city, setCity] = createSignal("nara");
  const seen: Element[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Input
        component="select"
        aria-label="City"
        value={city()}
        ref={(element: HTMLSelectElement) => seen.push(element)}
      >
        <option value="kobe">Kobe</option>
        <option value="nara">Nara</option>
      </Input>
    ),
    host,
  );
  flush();
  setCity("kobe");
  flush();
  expect(host.querySelector("select")?.value).toBe("kobe");
  expect(seen).toEqual([host.querySelector("select")]);
  dispose();
  host.remove();
});

test("an Input with component select and no default starts at its first option, also beside one whose value is the word undefined", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Input component="select" aria-label="Kind">
        <option value="null">Null</option>
        <option value="undefined">Undefined</option>
      </Input>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  expect(host.querySelector("select")?.value).toBe("null");
});

test("an Input with component select shows its value and not its defaultValue when it has both", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Input component="select" aria-label="City" value="kobe" defaultValue="nara">
        <option value="nara">Nara</option>
        <option value="kobe">Kobe</option>
      </Input>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  expect(host.querySelector("select")?.value).toBe("kobe");
});
