import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Accordion } = (await import("#/dist/index.js")) as typeof Library;

function mounted(chevron: (steps: number) => (() => Element) | string | undefined) {
  const [steps, setSteps] = createSignal(1);
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Accordion chevron={chevron(steps())} disableChevronRotation={steps() > 1}>
        <Accordion.Item value="a">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel>Panel</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  return { host, setSteps, dispose };
}

test("the element the chevron function made stays when the expression gives the same function", () => {
  let calls = 0;
  const mark = () => {
    calls += 1;
    return Object.assign(document.createElement("span"), { className: "mark", tabIndex: -1 });
  };
  const { host, setSteps, dispose } = mounted((steps) => (steps > 0 ? mark : undefined));
  const before = host.querySelector<HTMLElement>(".mark");
  before?.focus();
  expect(document.activeElement === before && before !== null, "focused before").toBe(true);
  setSteps(5);
  flush();
  expect.soft(calls, "calls").toBe(1);
  expect.soft(host.querySelector(".mark") === before, "the same element").toBe(true);
  expect.soft(document.activeElement === before, "its focus").toBe(true);
  dispose();
});

test("the default chevron stays when the expression gives undefined again", () => {
  const { host, setSteps, dispose } = mounted((steps) => (steps > 0 ? undefined : "x"));
  const before = host.querySelector("svg");
  expect(before !== null, "drawn before").toBe(true);
  setSteps(5);
  flush();
  expect(host.querySelector("svg") === before, "the same element").toBe(true);
  dispose();
});
