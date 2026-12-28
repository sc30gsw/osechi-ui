import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { atRest } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Button, Popover } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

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
  await atRest();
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
  await atRest();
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
    await atRest();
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

test("a component of a function that joins its own ref with the target's stays, with its focus, as the dropdown opens", async () => {
  const [opened, setOpened] = createSignal(false);
  const received: HTMLElement[] = [];
  using page = shown(() => (
    <Popover opened={opened()}>
      <Popover.Target>
        {(props) => (
          <Button
            {...props}
            data-testid="target"
            ref={[props.ref, (element: HTMLButtonElement) => received.push(element)]}
          >
            Target
          </Button>
        )}
      </Popover.Target>
      <Popover.Dropdown>Content</Popover.Dropdown>
    </Popover>
  ));
  const target = page.get("target");
  target.focus();
  setOpened(true);
  flush();
  await atRest();
  expect(target.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(target);
  expect(received).toEqual([target]);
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
  await atRest();
  expect(page.get("target").getAttribute("aria-expanded")).toBe("true");
  expect(page.get("target").getAttribute("aria-controls")).toBe("menu-dropdown");
});

const bareFields = {
  element: () => (
    <Popover.Target>
      <input aria-label="Field" data-testid="target" />
    </Popover.Target>
  ),
  function: () => (
    <Popover.Target>
      {(target) => <input aria-label="Field" data-testid="target" {...target} />}
    </Popover.Target>
  ),
} as const;

const bareButtons = {
  element: () => (
    <Popover.Target>
      <button data-testid="target">Send</button>
    </Popover.Target>
  ),
  function: () => (
    <Popover.Target>
      {(target) => (
        <button data-testid="target" {...target}>
          Send
        </button>
      )}
    </Popover.Target>
  ),
} as const;

const wrappers = {
  element: () => (
    <Popover.Target>
      <div aria-label="Wrapper" data-testid="target">
        <input aria-label="Field" />
      </div>
    </Popover.Target>
  ),
  function: () => (
    <Popover.Target>
      {(target) => (
        <div aria-label="Wrapper" data-testid="target" {...target}>
          <input aria-label="Field" />
        </div>
      )}
    </Popover.Target>
  ),
} as const;

const givenAs = ["element", "function"] as const;

test.for(givenAs)(
  "a field with no type is given none as a target, and takes text, given by %s",
  { tags: ["rule:part-bound-behaviour-slot"] },
  async (kind) => {
    using page = shown(() => (
      <Popover>
        {bareFields[kind]()}
        <Popover.Dropdown>Content</Popover.Dropdown>
      </Popover>
    ));
    await atRest();
    const field = page.get("target") as HTMLInputElement;
    expect(field.hasAttribute("type")).toBe(false);
    await userEvent.type(field, "a b");
    expect(field.value).toBe("a b");
  },
);

test.for(givenAs)(
  "a button with no type still submits its form as a target, given by %s",
  async (kind) => {
    const log = logged();
    using page = shown(() => (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          log.said.push("submit");
        }}
      >
        <Popover>
          {bareButtons[kind]()}
          <Popover.Dropdown>Sent</Popover.Dropdown>
        </Popover>
      </form>
    ));
    await atRest();
    await userEvent.click(page.get("target"));
    expect(log.said).toEqual(["submit"]);
  },
);

test.for(givenAs)(
  "a wrapper beside content that is loading is given no role and no tab stop, given by %s",
  async (kind) => {
    const load = Promise.withResolvers<string>();
    const Page = () => {
      const late = createMemo(() => load.promise);
      return (
        <>
          <Popover>
            {wrappers[kind]()}
            <Popover.Dropdown data-testid="dropdown">Content</Popover.Dropdown>
          </Popover>
          <i>{late()}</i>
        </>
      );
    };
    using page = shown(() => (
      <Loading fallback="...">
        <Page />
      </Loading>
    ));
    load.resolve("Late");
    await expect.poll(() => page.find("target")).not.toBeNull();
    await atRest();
    const wrapper = page.get("target");
    expect([wrapper.getAttribute("role"), wrapper.getAttribute("tabindex")]).toEqual([null, null]);
  },
);
