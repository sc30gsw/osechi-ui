import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Portal, OptionalPortal, FocusTrap } = (await import("#/dist/index.js")) as typeof Library;

const shared = "[data-osechi-shared-portal-node]";
const own = `[data-portal]:not(${shared})`;

function mounted(view: () => unknown) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view as () => never, host);
  flush();
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function found(selector: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`${selector} is not in the document.`);
  return element;
}

afterEach(() => {
  for (const node of document.querySelectorAll(shared)) node.remove();
});

test("a portal renders its children in a node of the body, not where it stands", async () => {
  using page = mounted(() => <Portal>test-portal</Portal>);
  await expect.poll(() => document.querySelector("[data-portal]")?.textContent).toBe("test-portal");
  expect(page.host.textContent).toBe("");
  expect(document.querySelector("[data-portal]")?.parentElement).toBe(document.body);
});

test("portals without a target and with reuseTargetNode false each get a node of their own", async () => {
  using _page = mounted(() => (
    <>
      <Portal reuseTargetNode={false}>one</Portal>
      <Portal reuseTargetNode={false}>two</Portal>
      <Portal reuseTargetNode={false}>three</Portal>
    </>
  ));
  await expect.poll(() => document.querySelectorAll(own).length).toBe(3);
  expect([...document.querySelectorAll(own)].map((node) => node.textContent)).toEqual([
    "one",
    "two",
    "three",
  ]);
});

test("a node of the portal's own goes with the portal", async () => {
  const [shown, setShown] = createSignal(true);
  using _page = mounted(() => (
    <>{shown() ? <Portal reuseTargetNode={false}>gone soon</Portal> : null}</>
  ));
  await expect.poll(() => document.querySelectorAll(own).length).toBe(1);
  setShown(false);
  flush();
  await expect.poll(() => document.querySelectorAll(own).length).toBe(0);
});

test("a portal writes its class, style and id on the node it creates", async () => {
  using _page = mounted(() => (
    <Portal reuseTargetNode={false} class="one  two" style={{ color: "red" }} id="made">
      content
    </Portal>
  ));
  await expect.poll(() => document.querySelector("#made")).not.toBeNull();
  const node = found("#made");
  expect([...node.classList]).toEqual(["one", "two"]);
  expect(node.style.color).toBe("red");
});

test("a portal splits its class at runs of spaces, tabs and line breaks and ignores an empty class", async () => {
  using _page = mounted(() => (
    <>
      <Portal reuseTargetNode={false} class="" id="no-class">
        empty
      </Portal>
      <Portal reuseTargetNode={false} class="hello  world" id="two-classes">
        spaces
      </Portal>
      <Portal reuseTargetNode={false} class={"first\tsecond\nthird\r\nfourth"} id="white-space">
        white space
      </Portal>
    </>
  ));
  await expect.poll(() => document.querySelectorAll(own).length).toBe(3);
  expect([...found("#no-class").classList]).toEqual([]);
  expect([...found("#two-classes").classList]).toEqual(["hello", "world"]);
  expect([...found("#white-space").classList]).toEqual(["first", "second", "third", "fourth"]);
});

test("portals share one node of the body by default", async () => {
  using _page = mounted(() => (
    <>
      <Portal>shared-1</Portal>
      <Portal>shared-2</Portal>
    </>
  ));
  await expect.poll(() => document.querySelectorAll(shared).length).toBe(1);
  expect(document.querySelector(shared)?.textContent).toBe("shared-1shared-2");
});

test("a portal makes a new shared node when the one it had is removed", async () => {
  using _first = mounted(() => <Portal>cached</Portal>);
  await expect.poll(() => document.querySelector(shared)).not.toBeNull();
  const firstNode = found(shared);
  firstNode.remove();
  using _second = mounted(() => <Portal>recreated</Portal>);
  await expect.poll(() => document.querySelector(shared)?.textContent).toBe("recreated");
  expect(document.querySelector(shared)).not.toBe(firstNode);
  expect(document.body.contains(document.querySelector(shared))).toBe(true);
});

test("a portal adopts a shared node that is already in the document", async () => {
  const manual = document.createElement("div");
  manual.setAttribute("data-osechi-shared-portal-node", "true");
  document.body.append(manual);
  using _page = mounted(() => <Portal>adopted</Portal>);
  await expect.poll(() => manual.textContent).toBe("adopted");
  expect(document.querySelectorAll(shared)).toHaveLength(1);
});

test("a portal given an element as target renders its children in it", async () => {
  const target = document.createElement("section");
  document.body.append(target);
  using _page = mounted(() => <Portal target={target}>in the element</Portal>);
  await expect.poll(() => target.textContent).toBe("in the element");
  target.remove();
});

test("a portal given a selector renders in the first match, and in a new node of the body when nothing matches", async () => {
  const target = document.createElement("section");
  target.id = "portal-target";
  document.body.append(target);
  using _page = mounted(() => (
    <>
      <Portal target="#portal-target">matched</Portal>
      <Portal target="#no-such-element" id="fallback">
        fallen back
      </Portal>
    </>
  ));
  await expect.poll(() => target.textContent).toBe("matched");
  await expect.poll(() => document.querySelector("#fallback")?.textContent).toBe("fallen back");
  expect(document.querySelector("#fallback")?.parentElement).toBe(document.body);
  target.remove();
});

test("a portal gives ref the node once", async () => {
  const ref = vi.fn();
  using _page = mounted(() => (
    <Portal reuseTargetNode={false} ref={ref}>
      content
    </Portal>
  ));
  await expect.poll(() => ref.mock.calls.length).toBe(1);
  expect(ref.mock.calls[0]?.[0]).toBe(document.querySelector(own));
});

test.for([true, false])(
  "a portal waits for the body before it renders (reuseTargetNode=%s)",
  async (reuse) => {
    const ref = vi.fn();
    const body = document.body;
    body.remove();
    const host = document.createElement("div");
    const dispose = render(
      (() => (
        <Portal reuseTargetNode={reuse} ref={ref}>
          <span>deferred-content</span>
        </Portal>
      )) as () => never,
      host,
    );
    try {
      flush();
      expect(ref).not.toHaveBeenCalled();
      document.documentElement.append(body);
      await expect.poll(() => ref.mock.calls.length).toBe(1);
      expect(ref.mock.calls[0]?.[0].textContent).toContain("deferred-content");
      expect(body.contains(ref.mock.calls[0]?.[0])).toBe(true);
    } finally {
      if (!body.isConnected) document.documentElement.append(body);
      dispose();
    }
  },
);

test("portals that wait for the body share one node once it is back", async () => {
  const body = document.body;
  body.remove();
  const host = document.createElement("div");
  const dispose = render(
    (() => (
      <>
        <Portal>first-deferred</Portal>
        <Portal>second-deferred</Portal>
      </>
    )) as () => never,
    host,
  );
  try {
    flush();
    document.documentElement.append(body);
    await expect.poll(() => document.querySelectorAll(shared).length).toBe(1);
    expect(document.querySelector(shared)?.textContent).toBe("first-deferredsecond-deferred");
  } finally {
    if (!body.isConnected) document.documentElement.append(body);
    dispose();
  }
});

test("an OptionalPortal renders in a portal, and in place when withinPortal is false", async () => {
  const [within, setWithin] = createSignal(true);
  using page = mounted(() => <OptionalPortal withinPortal={within()}>content</OptionalPortal>);
  await expect.poll(() => document.querySelector(shared)?.textContent).toBe("content");
  expect(page.host.textContent).toBe("");
  setWithin(false);
  flush();
  await expect.poll(() => page.host.textContent).toBe("content");
});

test("a focus trap holds focus in its element until it is made inactive", async () => {
  const [active, setActive] = createSignal(true);
  const innerRef = vi.fn();
  using page = mounted(() => (
    <>
      <button id="outside">outside</button>
      <FocusTrap active={active()} innerRef={innerRef}>
        <div id="trap">
          <button id="inside">inside</button>
        </div>
      </FocusTrap>
    </>
  ));
  await expect.poll(() => document.activeElement?.id).toBe("inside");
  expect(innerRef).toHaveBeenCalledWith(page.host.querySelector("#trap"));
  found("#outside", page.host).focus();
  await expect.poll(() => document.activeElement?.id).toBe("inside");
  setActive(false);
  flush();
  found("#outside", page.host).focus();
  await expect.poll(() => document.activeElement?.id).toBe("outside");
});

test("a focus trap renders no element of its own", () => {
  using page = mounted(() => (
    <FocusTrap>
      <div id="trap">content</div>
    </FocusTrap>
  ));
  expect(page.host.firstElementChild?.id).toBe("trap");
  expect(page.host.children).toHaveLength(1);
});

test("a portal given an invalid selector renders in a new node of the body", async () => {
  using _page = mounted(() => (
    <Portal target="[[" id="invalid-selector">
      invalid
    </Portal>
  ));
  await expect.poll(() => document.querySelector("#invalid-selector")?.textContent).toBe("invalid");
  expect(document.querySelector("#invalid-selector")?.parentElement).toBe(document.body);
});

test("a focus trap lets go of its element when the element is removed", async () => {
  const [shown, setShown] = createSignal(true);
  using page = mounted(() => (
    <>
      <button id="outside">outside</button>
      <FocusTrap>
        {shown() ? (
          <div id="trap">
            <button id="inside">inside</button>
          </div>
        ) : null}
      </FocusTrap>
    </>
  ));
  await expect.poll(() => document.activeElement?.id).toBe("inside");
  setShown(false);
  flush();
  found("#outside", page.host).focus();
  await expect.poll(() => document.activeElement?.id).toBe("outside");
});

test("a portal given a selector waits for the body before it makes a node", async () => {
  const body = document.body;
  body.remove();
  const host = document.createElement("div");
  const dispose = render(
    (() => (
      <Portal target="#no-such-element" id="late">
        late
      </Portal>
    )) as () => never,
    host,
  );
  try {
    flush();
    document.documentElement.append(body);
    await expect.poll(() => document.querySelector("#late")?.textContent).toBe("late");
  } finally {
    if (!body.isConnected) document.documentElement.append(body);
    dispose();
  }
});

test("a portal moves its children when its target changes, and gives ref each new node", async () => {
  const first = document.createElement("section");
  const second = document.createElement("section");
  document.body.append(first, second);
  const [target, setTarget] = createSignal<HTMLElement>(first);
  const ref = vi.fn();
  using _page = mounted(() => (
    <Portal target={target()} ref={ref}>
      <span>moving</span>
    </Portal>
  ));
  await expect.poll(() => first.textContent).toBe("moving");
  setTarget(second);
  flush();
  await expect.poll(() => second.textContent).toBe("moving");
  expect(first.textContent).toBe("");
  expect(ref.mock.calls.map(([node]) => node)).toEqual([first, second]);
  first.remove();
  second.remove();
});

test("a portal writes a custom property of its style on the node it creates", async () => {
  using _page = mounted(() => (
    <Portal reuseTargetNode={false} style={{ "--portal-z": "5" }} id="custom">
      content
    </Portal>
  ));
  await expect.poll(() => document.querySelector("#custom")).not.toBeNull();
  expect(found("#custom").style.getPropertyValue("--portal-z")).toBe("5");
});

test("a portal keeps its children and calls ref once when it is moved to the node it is already in", async () => {
  const target = document.createElement("section");
  document.body.append(target);
  target.id = "same-node";
  const [place, setPlace] = createSignal<HTMLElement | string>(target);
  const ref = vi.fn();
  using _page = mounted(() => (
    <Portal target={place()} ref={ref}>
      <span id="kept">kept</span>
    </Portal>
  ));
  await expect.poll(() => target.textContent).toBe("kept");
  const kept = found("#kept");
  setPlace("#same-node");
  flush();
  expect(found("#kept")).toBe(kept);
  expect(ref).toHaveBeenCalledOnce();
  target.remove();
});

test.for(["element", "selector"] as const)(
  "a portal whose target is found by %s renders in it while there is no body",
  (kind) => {
    const body = document.body;
    const target = document.createElement("section");
    target.id = "outside-the-body";
    document.documentElement.append(target);
    body.remove();
    const ref = vi.fn();
    const dispose = render(
      (() => (
        <Portal target={kind === "element" ? target : "#outside-the-body"} ref={ref}>
          explicit
        </Portal>
      )) as () => never,
      document.createElement("div"),
    );
    try {
      flush();
      expect(target.textContent).toBe("explicit");
      expect(ref.mock.calls).toEqual([[target]]);
      dispose();
      expect(target.isConnected).toBe(true);
    } finally {
      document.documentElement.append(body);
      dispose();
      target.remove();
    }
  },
);

test("a portal that waits for the body stops waiting when it is given an element", async () => {
  const body = document.body;
  const target = document.createElement("section");
  const [place, setPlace] = createSignal<HTMLElement>();
  const ref = vi.fn();
  body.remove();
  const dispose = render(
    (() => (
      <Portal target={place()} ref={ref}>
        placed
      </Portal>
    )) as () => never,
    document.createElement("div"),
  );
  try {
    flush();
    expect(ref).not.toHaveBeenCalled();
    setPlace(target);
    flush();
    expect(target.textContent).toBe("placed");
    document.documentElement.append(body);
    await new Promise((done) => setTimeout(done));
    expect(ref.mock.calls).toEqual([[target]]);
    expect(document.querySelector(shared)).toBeNull();
  } finally {
    if (!body.isConnected) document.documentElement.append(body);
    dispose();
  }
});

test("a portal that loses its target while there is no body waits for the body again", async () => {
  const body = document.body;
  const target = document.createElement("section");
  const [place, setPlace] = createSignal<HTMLElement | undefined>(target);
  using _page = mounted(() => <Portal target={place()}>placed</Portal>);
  expect(target.textContent).toBe("placed");
  body.remove();
  try {
    setPlace(undefined);
    flush();
    expect(target.textContent).toBe("");
    document.documentElement.append(body);
    await expect.poll(() => document.querySelector(shared)?.textContent).toBe("placed");
  } finally {
    if (!body.isConnected) document.documentElement.append(body);
  }
});

test("a portal given an element of another document renders its children there", () => {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const target = frame.contentDocument?.createElement("div");
  if (target === undefined) throw new Error("The frame has no document.");
  frame.contentDocument?.body.append(target);
  using _page = mounted(() => <Portal target={target}>framed</Portal>);
  expect(target.textContent).toBe("framed");
  expect(document.querySelector("[data-portal]")).toBeNull();
  frame.remove();
});

test("a portal given an empty target uses the shared node, as one given none does", () => {
  using _page = mounted(() => <Portal target="">empty</Portal>);
  expect(document.querySelector(shared)?.textContent).toBe("empty");
  expect(document.querySelectorAll(own)).toHaveLength(0);
});

test("a portal leaves out a style value that is undefined", () => {
  using _page = mounted(() => (
    <Portal reuseTargetNode={false} style={{ "--portal-z": undefined, color: "red" }} id="partly">
      content
    </Portal>
  ));
  expect(found("#partly").style.getPropertyValue("--portal-z")).toBe("");
  expect(found("#partly").style.color).toBe("red");
});

test("a portal given a target keeps its children when reuseTargetNode changes", () => {
  const [reuse, setReuse] = createSignal(true);
  using _page = mounted(() => (
    <Portal target="#no-such-element" id="fallback" reuseTargetNode={reuse()}>
      <span id="kept">kept</span>
    </Portal>
  ));
  const kept = found("#kept");
  setReuse(false);
  flush();
  expect(found("#kept")).toBe(kept);
});
