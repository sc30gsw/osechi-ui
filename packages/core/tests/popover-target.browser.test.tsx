import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Popover } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const settled = () => new Promise((resolve) => setTimeout(resolve, 50));

test("a field keeps its type and takes text as a target, given as an element and by a function", async () => {
  using page = shown(() => (
    <>
      <Popover>
        <Popover.Target>
          <input aria-label="Element" data-testid="element" type="search" />
        </Popover.Target>
        <Popover.Dropdown>One</Popover.Dropdown>
      </Popover>
      <Popover>
        <Popover.Target>
          {(target) => (
            <input aria-label="Function" data-testid="function" type="search" {...target} />
          )}
        </Popover.Target>
        <Popover.Dropdown>Two</Popover.Dropdown>
      </Popover>
    </>
  ));
  await settled();
  for (const name of ["element", "function"]) {
    const field = page.get(name) as HTMLInputElement;
    expect(field.getAttribute("type")).toBe("search");
    await userEvent.type(field, "a b");
    expect(field.value).toBe("a b");
  }
});

test("a submit button still submits its form as a target", async () => {
  const log = logged();
  using page = shown(() => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        log.said.push("submit");
      }}
    >
      <Popover>
        <Popover.Target>
          <button data-testid="target" type="submit">
            Send
          </button>
        </Popover.Target>
        <Popover.Dropdown>Sent</Popover.Dropdown>
      </Popover>
    </form>
  ));
  await settled();
  await userEvent.click(page.get("target"));
  expect(log.said).toEqual(["submit"]);
});

for (const controlled of [true, false]) {
  test(`a wrapper around a field gets no role and no tab stop, ${controlled ? "controlled" : "uncontrolled"}`, async () => {
    using page = shown(() => (
      <>
        <Popover {...(controlled ? { opened: false } : {})}>
          <Popover.Target>
            <div aria-label="Element" data-testid="element">
              <input aria-label="Name" />
            </div>
          </Popover.Target>
          <Popover.Dropdown>One</Popover.Dropdown>
        </Popover>
        <Popover {...(controlled ? { opened: false } : {})}>
          <Popover.Target>
            {(target) => (
              <div
                {...target}
                aria-label="Function"
                data-testid="function"
                role="group"
                tabindex="-1"
              />
            )}
          </Popover.Target>
          <Popover.Dropdown>Two</Popover.Dropdown>
        </Popover>
      </>
    ));
    await settled();
    const written = (name: string) =>
      ["role", "tabindex"].map((attribute) => page.get(name).getAttribute(attribute));
    expect(written("element")).toEqual([null, null]);
    expect(written("function")).toEqual(["group", "-1"]);
  });
}

test("a handler that leaves the props of Popover.Target is not called, and one that joins them is", async () => {
  const log = logged();
  const [given, setGiven] = createSignal<Partial<Record<"onFocus" | "onBlur", () => void>>>({
    onFocus: log.say("focus"),
  });
  using page = shown(() => (
    <Popover>
      <Popover.Target {...given()}>
        <button data-testid="target" type="button">
          Target
        </button>
      </Popover.Target>
      <Popover.Dropdown>Content</Popover.Dropdown>
    </Popover>
  ));
  const target = page.get("target");
  target.dispatchEvent(new FocusEvent("focus"));
  expect(log.said).toEqual(["focus"]);
  setGiven({ onBlur: log.say("blur") });
  flush();
  const thrown: string[] = [];
  const hear = (event: ErrorEvent) => {
    event.preventDefault();
    thrown.push(String(event.error));
  };
  window.addEventListener("error", hear);
  target.dispatchEvent(new FocusEvent("focus"));
  target.dispatchEvent(new FocusEvent("blur"));
  window.removeEventListener("error", hear);
  expect(thrown).toEqual([]);
  expect(log.said).toEqual(["focus", "blur"]);
});

test("a disabled Popover that is opened says that it is expanded", async () => {
  using page = shown(() => (
    <Popover disabled id="menu" opened>
      <Popover.Target>
        <button data-testid="target" type="button">
          Target
        </button>
      </Popover.Target>
      <Popover.Dropdown>Content</Popover.Dropdown>
    </Popover>
  ));
  await settled();
  expect(page.get("target").getAttribute("aria-expanded")).toBe("true");
  expect(page.get("target").getAttribute("aria-controls")).toBe("menu-dropdown");
});
