import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest, ended, endsByHand, framesDrawn, heldPartway } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Button, FloatingIndicator } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const names = ["one", "two", "three"] as const;
type Name = (typeof names)[number];

const widths = { one: 60, two: 100, three: 140 } as const;

function liesOver(one: HTMLElement, other: HTMLElement): boolean {
  const [box, over] = [one.getBoundingClientRect(), other.getBoundingClientRect()];
  return (["left", "top", "width", "height"] as const).every(
    (side) => Math.abs(box[side] - over[side]) < 1,
  );
}

async function paintedWith(change: () => void): Promise<void> {
  await new Promise(requestAnimationFrame);
  change();
  await new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = resolve;
    port2.postMessage(undefined);
  });
}

function mounted(
  given: Partial<Library.FloatingIndicatorProps> = {},
  initial?: Name,
  around: HTMLElement | ShadowRoot = document.body,
) {
  const calls: string[] = [];
  const [parent, setParent] = createSignal<HTMLElement>();
  const [targets, setTargets] = createSignal<Partial<Record<Name, HTMLElement>>>({});
  const [chosen, setChosen] = createSignal(initial);
  const target = () => {
    const name = chosen();
    return name && targets()[name];
  };
  const host = document.createElement("div");
  around.append(host);
  const dispose = render(
    () => (
      <div ref={setParent} style={{ position: "relative", display: "flex", width: "500px" }}>
        <For each={names}>
          {(name) => (
            <button
              ref={(element) => {
                setTargets((known) => ({ ...known, [name]: element }));
              }}
              style={{ width: `${widths[name]}px`, height: "30px", "flex-shrink": 0 }}
            >
              {name}
            </button>
          )}
        </For>
        <FloatingIndicator
          target={target()}
          parent={parent()}
          transitionDuration={endsByHand}
          onTransitionStart={() => calls.push("start")}
          onTransitionEnd={() => calls.push("end")}
          {...given}
        />
      </div>
    ),
    host,
  );
  flush();
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const indicator = () => host.querySelector<HTMLElement>(".osechi-FloatingIndicator-root");
  const drawn = () => {
    const element = indicator();
    if (element === null) throw new Error("the indicator is not rendered");
    return element;
  };
  const button = (name: Name) => {
    const found = [...host.querySelectorAll("button")].find((each) => each.textContent === name);
    if (found === undefined) throw new Error(`no button ${name}`);
    return found;
  };
  return {
    calls,
    indicator,
    drawn,
    button,
    parent: host.firstElementChild as HTMLElement,
    slides: () => drawn().getAnimations().length > 0,
    isOver: (name: Name) => liesOver(drawn(), button(name)),
    choose: (name: Name | undefined) => {
      setChosen(name);
      flush();
    },
  };
}

test("it renders nothing without a target or a parent, and takes its first place without a slide or a call", () => {
  const page = mounted();
  expect(page.indicator(), "no target").toBeNull();

  page.choose("two");
  expect(page.isOver("two"), "the first target").toBe(true);
  expect(page.slides(), "the first target").toBe(false);
  expect(page.calls).toEqual([]);

  page.choose(undefined);
  expect(page.indicator(), "the target is gone").toBeNull();

  page.choose("three");
  expect(page.isOver("three"), "a target after none").toBe(true);
  expect(page.slides(), "a target after none").toBe(false);
  expect(page.calls).toEqual([]);

  const alone = mounted({ parent: null }, "one");
  expect(alone.indicator(), "no parent").toBeNull();
});

test("it slides to another target between a start and an end", async () => {
  const page = mounted({}, "one");
  page.choose("three");
  expect(page.calls, "at the change").toEqual(["start"]);

  await heldPartway(page.drawn());
  const left = page.drawn().getBoundingClientRect().left;
  expect(left, "on the way").toBeGreaterThan(page.button("one").getBoundingClientRect().left);
  expect(left, "on the way").toBeLessThan(page.button("three").getBoundingClientRect().left);

  await ended(page.drawn());
  await expect.poll(() => page.calls).toEqual(["start", "end"]);
  expect(page.isOver("three")).toBe(true);
});

test("a slide that another interrupts goes on from where it is and reports one end", async () => {
  const page = mounted({ transitionDuration: 10_000 }, "one");
  const travelled = () =>
    page.drawn().getBoundingClientRect().left - page.button("one").getBoundingClientRect().left;
  page.choose("three");
  await expect.poll(travelled, { timeout: 5000 }).toBeGreaterThan(20);
  const before = travelled();

  page.choose("two");
  expect(Math.abs(travelled() - before), "no jump").toBeLessThan(5);
  expect(page.calls).toEqual(["start", "start"]);

  await ended(page.drawn());
  await expect.poll(() => page.calls).toEqual(["start", "start", "end"]);
  await framesDrawn();
  expect(page.calls, "the interrupted one").toEqual(["start", "start", "end"]);
  expect(page.isOver("two")).toBe(true);
});

test("a slide to a target that asks for no time starts and ends at once", async () => {
  const page = mounted({ transitionDuration: 0 }, "one");
  page.choose("two");

  await expect.poll(() => page.calls).toEqual(["start", "end"]);
  expect(page.isOver("two")).toBe(true);
});

test("it follows a resize of its target and of its parent at once, with no call", async () => {
  const page = mounted({}, "two");
  await framesDrawn();
  page.button("two").style.width = "180px";
  await expect.poll(() => page.isOver("two")).toBe(true);
  expect(page.slides(), "the target").toBe(false);

  page.parent.style.justifyContent = "flex-end";
  page.parent.style.width = "450px";
  await framesDrawn();
  await expect.poll(() => page.isOver("two")).toBe(true);
  expect(page.slides(), "the parent").toBe(false);
  expect(page.calls).toEqual([]);
});

test("a resize in the middle of a slide puts it over the target and ends the slide", async () => {
  const page = mounted({}, "one");
  await framesDrawn();
  page.choose("two");
  await framesDrawn();
  expect(page.slides(), "the first report of the new target's size").toBe(true);

  page.button("two").style.width = "180px";
  await expect.poll(() => page.calls).toEqual(["start", "end"]);
  expect(page.isOver("two")).toBe(true);
});

test("it slides to its target when the target takes another place among the children", async () => {
  const page = mounted({}, "one");
  page.parent.append(page.button("one"));
  await expect.poll(() => page.calls).toEqual(["start"]);
  expect(page.slides()).toBe(true);
  await ended(page.drawn());
  expect(page.isOver("one")).toBe(true);
});

test("a change of the direction of the page moves it at once", async () => {
  const { dir } = document.documentElement;
  onTestFinished(() => {
    document.documentElement.dir = dir;
  });
  const page = mounted({}, "one");
  document.documentElement.dir = "rtl";
  await expect.poll(() => page.isOver("one")).toBe(true);
  expect(page.slides()).toBe(false);
  expect(page.calls).toEqual([]);
});

test("it is not visible while its target is hidden or out of the page, and comes back without a slide", async () => {
  const page = mounted({}, "two");
  await framesDrawn();
  page.button("two").style.display = "none";
  await expect.poll(() => getComputedStyle(page.drawn()).visibility).toBe("hidden");

  page.button("two").style.display = "";
  await expect.poll(() => getComputedStyle(page.drawn()).visibility).toBe("visible");
  expect(page.isOver("two")).toBe(true);
  expect(page.slides()).toBe(false);

  page.parent.style.display = "none";
  await expect.poll(() => getComputedStyle(page.drawn()).visibility).toBe("hidden");
  page.choose("three");
  page.parent.style.display = "flex";
  await expect.poll(() => page.isOver("three")).toBe(true);
  expect(page.slides(), "a parent shown again").toBe(false);

  page.button("three").remove();
  await expect.poll(() => getComputedStyle(page.drawn()).visibility).toBe("hidden");
  expect(page.calls).toEqual([]);
});

test("a transition of an element around it that ends puts it over its target, and shows one that waited for it", async () => {
  const page = mounted({ displayAfterTransitionEnd: true }, "one");
  const around = document.createElement("div");
  onTestFinished(() => around.remove());
  document.body.append(around);
  around.append(page.parent.parentElement as HTMLElement);
  around.style.cssText = `transform: scale(0.5); transition: transform ${endsByHand}ms;`;
  getComputedStyle(around).getPropertyValue("transform");
  around.style.transform = "scale(1)";

  await heldPartway(around);
  page.choose("two");
  expect(page.drawn().checkVisibility(), "while the parent moves").toBe(false);
  expect(page.calls, "while it waits").toEqual([]);

  await ended(around);
  await expect.poll(() => page.drawn().checkVisibility()).toBe(true);
  expect(page.isOver("two")).toBe(true);
  expect(page.slides()).toBe(false);
});

test("a transition of the caller's own goes on when it jumps", async () => {
  const page = mounted(
    { style: { transition: `background-color ${endsByHand}ms`, background: "rgb(0, 0, 0)" } },
    "two",
  );
  await framesDrawn();
  page.drawn().style.background = "rgb(255, 255, 255)";
  await framesDrawn();
  expect(page.slides(), "its colour").toBe(true);
  page.button("two").style.width = "180px";
  await expect.poll(() => page.isOver("two")).toBe(true);
  expect(page.slides(), "its colour").toBe(true);
});

test("it lies on the layout place of a target that a press makes smaller, and of one in a scaled element, with no slide cut short", async () => {
  const page = mounted({}, "one");
  const inner = document.createElement("div");
  inner.style.cssText = "display: flex; transform: translate(9px, 4px) scale(0.8);";
  page.parent.insertBefore(inner, page.button("three"));
  inner.append(page.button("three"));
  await framesDrawn();
  for (const name of ["two", "three"] as const) {
    page.calls.length = 0;
    page.button(name).style.cssText += "transform: scale(0.9); translate: 5px; rotate: 10deg;";
    page.choose(name);
    await framesDrawn();
    page.button(name).style.transform = "scale(0.95)";
    page.button("one").style.height = name === "two" ? "30.5px" : "30px";
    await framesDrawn();
    expect(page.calls, name).toEqual(["start"]);
    await ended(page.drawn());
    page.button(name).style.cssText += "transform: none; translate: none; rotate: none;";
    inner.style.transform = "none";
    await framesDrawn();
    expect(page.isOver(name), name).toBe(true);
    inner.style.transform = "translate(9px, 4px) scale(0.8)";
  }
});

test("after a press of a Button it lies on the whole Button", async () => {
  const [chosen, setChosen] = createSignal<HTMLElement>();
  const [parent, setParent] = createSignal<HTMLElement>();
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <div ref={setParent} style={{ position: "relative", padding: "20px" }}>
        <Button w={300} onClick={({ currentTarget }) => setChosen(currentTarget)}>
          Pressed
        </Button>
        <FloatingIndicator target={chosen()} parent={parent()} />
      </div>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const button = host.querySelector("button") as HTMLElement;
  await userEvent.click(button, { delay: 200 });
  await atRest();
  const indicator = host.querySelector(".osechi-FloatingIndicator-root") as HTMLElement;
  expect(button.getBoundingClientRect().width).toBe(300);
  expect(liesOver(indicator, button)).toBe(true);
});

test("a parent of a fractional width whose scale settles cuts no slide short", async () => {
  const page = mounted({}, "one");
  page.parent.style.cssText += `width: 500.4px; transition: transform ${endsByHand}ms;`;
  page.parent.style.transform = "scale(0.95)";
  await ended(page.parent);
  page.parent.style.transform = "scale(1)";
  await heldPartway(page.parent);
  page.choose("three");
  await ended(page.parent);
  await framesDrawn();
  expect(page.calls).toEqual(["start"]);
  expect(page.slides()).toBe(true);
});

test("in a shadow root an indicator that waits is shown once a transition around it ends, in its own tree or around the host", async () => {
  for (const where of ["parent", "host"] as const) {
    const outer = document.createElement("div");
    onTestFinished(() => outer.remove());
    document.body.append(outer);
    const page = mounted(
      { displayAfterTransitionEnd: true },
      "one",
      outer.attachShadow({ mode: "open" }),
    );
    const moving = where === "parent" ? page.parent : outer;
    moving.style.opacity = "0.5";
    getComputedStyle(moving).getPropertyValue("opacity");
    moving.style.cssText += `opacity: 1; transition: opacity ${endsByHand}ms;`;
    await heldPartway(moving);
    expect(getComputedStyle(page.drawn()).display, `${where}, before`).toBe("none");
    await ended(moving);
    await expect
      .poll(() => [where, getComputedStyle(page.drawn()).display])
      .toEqual([where, "block"]);
  }
});

test("a transition of the parent that ends while there is no target shows an indicator that waited for it", async () => {
  const page = mounted({ displayAfterTransitionEnd: true });
  page.parent.dispatchEvent(new TransitionEvent("transitionend", { bubbles: true }));
  await framesDrawn();
  page.choose("two");
  expect(page.drawn().checkVisibility()).toBe(true);
  expect(page.isOver("two")).toBe(true);
});

test("it follows a target that a sibling moves, one beside an element around the target and one that came later too", async () => {
  const page = mounted({}, "three");
  const inner = document.createElement("div");
  inner.style.cssText = "display: flex;";
  const beside = document.createElement("i");
  beside.style.cssText = "width: 10px;";
  page.parent.append(inner);
  inner.append(beside, page.button("three"));
  await ended(page.drawn());
  page.calls.length = 0;
  const moves = [
    ["a child of the parent", page.button("one")],
    ["one beside the target", beside],
  ] as const;
  for (const [says, sibling] of moves) {
    sibling.style.width = "120px";
    await expect.poll(() => page.isOver("three"), { message: says }).toBe(true);
    expect(page.slides(), says).toBe(false);
  }
  expect(page.calls).toEqual([]);
});

test("it follows a change of the padding of a parent of fixed size", async () => {
  const page = mounted({}, "two");
  page.parent.style.boxSizing = "border-box";
  page.parent.style.height = "200px";
  await framesDrawn();
  await paintedWith(() => {
    page.parent.style.padding = "40px";
  });
  expect(page.isOver("two")).toBe(true);
  expect(page.calls).toEqual([]);
});

test("a target that grows with a new child is followed at once, with no call", async () => {
  const page = mounted({}, "two");
  page.button("two").style.width = "auto";
  await framesDrawn();
  const badge = document.createElement("span");
  badge.style.cssText = "display: inline-block; width: 90px;";
  await paintedWith(() => page.button("two").append(badge));
  expect(liesOver(page.drawn(), badge.parentElement as HTMLElement)).toBe(true);
  expect(page.slides()).toBe(false);
  expect(page.calls).toEqual([]);
});

test("a resize is followed in the frame that paints it", async () => {
  const page = mounted({}, "two");
  await framesDrawn();
  await paintedWith(() => {
    page.button("two").style.width = "180px";
  });
  expect(page.isOver("two")).toBe(true);
});

test("the end of a slide does not wait for a transition of the caller's own", async () => {
  const place = ["transform", "width", "height"].map((name) => `${name} 50ms`).join(", ");
  const page = mounted(
    {
      style: {
        transition: `${place}, background-color ${endsByHand}ms`,
        background: "rgb(0, 0, 0)",
      },
    },
    "one",
  );
  await framesDrawn();
  page.drawn().style.background = "rgb(255, 255, 255)";
  page.choose("two");
  await expect.poll(() => page.calls).toEqual(["start", "end"]);
  expect(page.slides(), "its colour").toBe(true);
});

function placedIn(
  markup: string,
  style = "",
  given: Partial<Library.FloatingIndicatorProps> = {},
  within: Document = document,
) {
  const host = within.createElement("div");
  host.innerHTML = `<style>.box { display: block; width: 80px; height: 30px; margin: 0; padding: 0; border: 0 }</style><div style="position: relative; width: 400px; ${style}">${markup}<div></div></div>`;
  within.body.append(host);
  const parent = host.children[1] as HTMLElement;
  const part = (name: string) => parent.querySelector(`#${name}`) as HTMLElement;
  const [target, setTarget] = createSignal(part("target"));
  const calls: string[] = [];
  let isGone = false;
  const unmount = render(
    () => (
      <FloatingIndicator
        target={target()}
        parent={parent}
        onTransitionStart={() => calls.push("start")}
        onTransitionEnd={() => calls.push("end")}
        {...given}
      />
    ),
    parent.lastElementChild as HTMLElement,
  );
  flush();
  const dispose = () => {
    if (!isGone) unmount();
    isGone = true;
  };
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const drawn = () => parent.querySelector(".osechi-FloatingIndicator-root") as HTMLElement;
  const offBy = () => {
    const [box, over] = [target().getBoundingClientRect(), drawn().getBoundingClientRect()];
    return Math.max(
      ...(["left", "top", "width", "height"] as const).map((side) =>
        Math.abs(box[side] - over[side]),
      ),
    );
  };
  return {
    calls,
    dispose,
    drawn,
    offBy,
    parent,
    part,
    choose: (name: string) => {
      setTarget(part(name));
      flush();
    },
  };
}

const target = '<button class="box" id="target">x</button>';

const longText = "a rather long link that goes on to the next line of this narrow parent and more";

const layouts: readonly (readonly [says: string, markup: string, style: string])[] = [
  [
    "a cell of a table",
    `<table style="border: 6px solid; border-spacing: 4px; margin: 9px"><tr><td>a<td style="border: 5px solid; padding: 3px">${target}</table>`,
    "",
  ],
  [
    "a cell whose borders collapse",
    `<table style="border: 6px solid; border-collapse: collapse; margin: 9px"><tr><td>a<td style="border: 8px solid; padding: 3px">${target}</table>`,
    "",
  ],
  ["text on two lines", `some words <a id="target">${longText}</a> after it`, "width: 200px"],
  [
    "an absolute box in a scroller that does not contain it",
    `<div id="scroller" style="overflow: scroll; height: 100px"><div style="height: 400px"></div><button class="box" id="target" style="position: absolute; top: 10px; left: 10px">x</button></div>`,
    "",
  ],
  ["a parent with zoom", target, "padding: 20px; zoom: 1.5"],
  ["an element with zoom around it", `<div style="padding: 20px; zoom: 1.5">${target}</div>`, ""],
  [
    "positioned elements at fractions of a pixel",
    `<div style="position: relative; padding: 0.4px">`.repeat(5) + target + "</div>".repeat(5),
    "",
  ],
  [
    "a scaled parent of no height",
    `<div style="position: absolute; top: 40px">${target}</div>`,
    "height: 0; transform: scale(0.5)",
  ],
];

test.each(layouts)("it lies on %s", async (_says, markup, style) => {
  const page = placedIn(markup, style);
  page.parent.querySelector("#scroller")?.scrollTo(0, 50);
  await framesDrawn(8);
  expect(page.offBy()).toBeLessThan(0.1);
});

const wide = '<div style="height: 200px; width: 900px"></div>';

const moves: readonly (readonly [
  says: string,
  markup: string,
  style: string,
  move: (page: ReturnType<typeof placedIn>) => void,
])[] = [
  [
    "its own margin",
    target,
    "",
    ({ part }) => {
      part("target").style.marginLeft = "1px";
    },
  ],
  [
    "the alignment of the parent",
    target,
    "display: flex",
    ({ parent }) => {
      parent.style.justifyContent = "center";
    },
  ],
  [
    "the direction of the parent",
    target,
    "",
    ({ parent }) => {
      parent.dir = "rtl";
    },
  ],
  [
    "a scroller between it and the parent, out of its view",
    `<div id="scroller" style="overflow: auto; height: 100px">${wide}${target}${wide}</div>`,
    "",
    ({ part }) => {
      part("scroller").scrollTop = 20;
    },
  ],
  [
    "a scroller in a scroller",
    `<div style="overflow: auto; height: 90px">${wide}<div id="scroller" style="overflow: hidden; height: 60px">${target}${wide}</div>${wide}</div>`,
    "",
    ({ part }) => {
      part("scroller").scrollTop = 9;
    },
  ],
  [
    "a scroller that moves with it out of view",
    `<div id="scroller" style="overflow: auto; height: 60px">${wide}${target}</div>`,
    "",
    ({ part }) => {
      part("scroller").style.marginTop = "9px";
    },
  ],
  [
    "a sibling that display: contents hides",
    `<div style="display: contents"><i id="sibling" style="width: 20px"></i></div>${target}`,
    "display: flex; height: 50px",
    ({ part }) => {
      part("sibling").style.width = "50px";
    },
  ],
  [
    "the text beside it",
    '<span id="sibling">one</span> <b id="target">two</b>',
    "height: 50px",
    ({ part }) => {
      (part("sibling").firstChild as Text).data = "one two three";
    },
  ],
  [
    "its own text that grows shorter",
    '<b id="target">one two three four</b>',
    "height: 50px",
    ({ part }) => {
      (part("target").firstChild as Text).data = "one";
    },
  ],
  [
    "its margin in a parent that is scaled",
    target,
    "transform: scale(0.6, 0.8); height: 100px",
    ({ part }) => {
      part("target").style.marginLeft = "9px";
    },
  ],
];

test.each(moves)(
  "it follows a target moved by %s, with no slide and no call",
  async (_says, markup, style, move) => {
    const page = placedIn(markup, style);
    await framesDrawn(8);
    const before = page.part("target").getBoundingClientRect();
    move(page);
    const after = page.part("target").getBoundingClientRect();
    expect([after.left, after.top, after.width]).not.toEqual([
      before.left,
      before.top,
      before.width,
    ]);
    await expect.poll(page.offBy).toBeLessThan(0.1);
    expect(page.drawn().getAnimations()).toEqual([]);
    expect(page.calls).toEqual([]);
  },
);

test("no report of a resize reaches the page as an error, with two indicators in a parent whose scroll bars come and go, and with one that takes part in the layout", async () => {
  const errors: string[] = [];
  const listening = new AbortController();
  onTestFinished(() => listening.abort());
  window.addEventListener(
    "error",
    (event) => {
      errors.push(event.message);
      event.preventDefault();
    },
    { signal: listening.signal },
  );
  const page = placedIn(target, "overflow: auto; max-height: 200px");
  const beside = document.createElement("div");
  page.parent.append(beside);
  const dispose = render(
    () => <FloatingIndicator target={page.part("target")} parent={page.parent} />,
    beside,
  );
  onTestFinished(dispose);
  const inFlow = placedIn(target, "", { unstyled: true });
  await framesDrawn(8);
  for (const [width, height] of [
    ["900px", "300px"],
    ["80px", "30px"],
    ["900px", "30px"],
  ]) {
    for (const { part } of [page, inFlow])
      part("target").style.cssText = `width: ${width}; height: ${height}`;
    await framesDrawn(8);
    expect(page.offBy()).toBeLessThan(0.1);
  }
  expect(errors).toEqual([]);
});

test("a press of a target of fractional size cuts no slide to it short, and the indicator comes to rest on its exact place", async () => {
  const boxes = ["one", "target"].map(
    (id) =>
      `<button class="box" id="${id}" style="width: 80.4px; height: 30.4px; margin: 0.3px">x</button>`,
  );
  const page = placedIn(boxes.join(""), "", { transitionDuration: endsByHand });
  page.choose("one");
  await ended(page.drawn());
  page.calls.length = 0;
  page.part("target").style.transform = "scale(0.97)";
  page.choose("target");
  await framesDrawn(8);
  page.part("target").style.transform = "";
  await framesDrawn(8);
  expect(page.calls, "while it slides").toEqual(["start"]);
  await ended(page.drawn());
  await expect.poll(() => page.calls).toEqual(["start", "end"]);
  await expect.poll(page.offBy).toBeLessThan(0.1);
});

test("an indicator that waits, mounted before the page takes it in, is shown once a transition around it ends", async () => {
  const [around, parent, over, slot] = ["div", "div", "button", "div"].map((name) =>
    document.createElement(name),
  );
  parent.style.position = "relative";
  parent.append(over, slot);
  const dispose = render(
    () => <FloatingIndicator target={over} parent={parent} displayAfterTransitionEnd />,
    slot,
  );
  flush();
  around.append(parent);
  document.body.append(around);
  onTestFinished(() => {
    dispose();
    around.remove();
  });
  const shown = () => (slot.firstElementChild as HTMLElement).checkVisibility();
  await framesDrawn();
  expect(shown(), "before").toBe(false);
  around.dispatchEvent(new TransitionEvent("transitionend", { bubbles: true }));
  await expect.poll(shown).toBe(true);
});

test("in the document of a frame it lies on its target, slides, reports the end and follows", async () => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "width: 600px; height: 300px";
  document.body.append(frame);
  onTestFinished(() => frame.remove());
  const within = frame.contentDocument as Document;
  const loaded = [...document.querySelectorAll("link[rel=stylesheet]")].map(
    (link) =>
      new Promise((resolve) => {
        const copy = within.importNode(link, true);
        copy.addEventListener("load", resolve);
        within.head.append(copy);
      }),
  );
  await Promise.all(loaded);
  const page = placedIn(
    `<div style="position: relative; border: 5px solid">${target}<button class="box" id="other">y</button></div>`,
    "margin: 50px",
    { transitionDuration: 300 },
    within,
  );
  await framesDrawn();
  expect(page.offBy()).toBeLessThan(0.1);
  page.choose("other");
  await framesDrawn();
  expect(page.calls, "while it slides").toEqual(["start"]);
  await expect.poll(() => page.calls).toEqual(["start", "end"]);
  await expect.poll(page.offBy).toBeLessThan(0.1);
  page.part("other").style.marginLeft = "20px";
  await expect.poll(page.offBy).toBeLessThan(0.1);
});

test("it creates its children once", () => {
  let created = 0;
  const Child = () => {
    created += 1;
    return <i />;
  };
  const page = mounted({}, "one");
  const host = document.createElement("div");
  const dispose = render(
    () => (
      <FloatingIndicator target={page.button("one")} parent={page.parent}>
        <Child />
      </FloatingIndicator>
    ),
    host,
  );
  onTestFinished(dispose);
  flush();
  expect(created).toBe(1);
  expect(host.querySelectorAll("i")).toHaveLength(1);
});

test.each([
  [30, -8],
  [-20, 12],
  [120, 0],
])(
  "it follows a target that moves %i px to the right and %i px down at once",
  async (right, down) => {
    const page = placedIn(target, "height: 200px; padding: 60px");
    page.part("target").style.cssText = "width: 90px; height: 36px";
    await framesDrawn(12);
    page.part("target").style.margin = `${down}px 0 0 ${right}px`;
    await expect.poll(page.offBy).toBeLessThan(0.1);
  },
);

const row = ["one", "target", "three"].map((id) => `<button class="box" id="${id}">x</button>`);

const causes: readonly (readonly [
  says: string,
  cause: (page: ReturnType<typeof placedIn>) => void,
])[] = [
  [
    "the children take another order",
    ({ parent, part }) => parent.insertBefore(part("target"), part("three").nextSibling),
  ],
  [
    "a transition of the parent ends",
    ({ parent, part }) => {
      part("target").style.marginLeft = "40px";
      parent.dispatchEvent(new TransitionEvent("transitionend", { bubbles: true }));
    },
  ],
  [
    "its slide ends",
    ({ drawn, part }) => {
      part("target").style.marginLeft = "40px";
      for (const slide of drawn().getAnimations()) slide.finish();
    },
  ],
];

const soonAfter = causes.flatMap(([says, cause]) =>
  [0, 1, 2, 3, 4].map((frames) => [says, frames, cause] as const),
);

test.each(soonAfter)(
  "it follows the next move too when %s %i frames after a choice",
  async (_says, frames, cause) => {
    const page = placedIn(row.join(""), "display: flex; height: 100px");
    page.choose("one");
    await framesDrawn(12);
    page.choose("target");
    await framesDrawn(frames);
    cause(page);
    await atRest();
    await framesDrawn(12);
    expect(page.offBy(), "after it").toBeLessThan(0.1);
    const { style } = page.part("target");
    style.marginLeft = `${(Number.parseFloat(style.marginLeft) || 0) - 10}px`;
    await expect.poll(page.offBy, { message: "after the next move" }).toBeLessThan(0.1);
  },
);

test("it keeps no more observers while a list in the parent scrolls, and none once it is gone", async () => {
  const live = new Set<object>();
  for (const name of ["IntersectionObserver", "MutationObserver", "ResizeObserver"] as const) {
    const Observer = globalThis[name] as unknown as new (...given: unknown[]) => MutationObserver;
    vi.stubGlobal(
      name,
      class extends Observer {
        override observe(...given: Parameters<MutationObserver["observe"]>) {
          live.add(this);
          super.observe(...given);
        }
        override disconnect() {
          live.delete(this);
          super.disconnect();
        }
      },
    );
  }
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const rows = Array.from({ length: 40 }, () => '<i class="box"></i>').join("");
  const page = placedIn(
    `<div id="list" style="overflow: auto; height: 200px">${target}${rows}</div>`,
  );
  const list = page.part("list");
  const scrolled = async (top: number) => {
    list.scrollTo({ top, behavior: "smooth" });
    await expect.poll(() => list.scrollTop).toBe(top);
  };
  await framesDrawn(12);
  const atFirst = live.size;
  expect(atFirst).toBeGreaterThan(0);
  for (let round = 0; round < 6; round += 1) {
    await scrolled(60);
    await scrolled(0);
  }
  await framesDrawn(12);
  expect(live.size, "after the scrolls").toBe(atFirst);
  list.scrollTo({ top: 60, behavior: "smooth" });
  await framesDrawn(4);
  page.dispose();
  await framesDrawn(12);
  expect(live.size, "once it is gone").toBe(0);
});

test("in a browser that has neither observer it still slides to its target and lies on it", async () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  vi.stubGlobal("ResizeObserver", undefined);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const page = placedIn(row.join(""), "display: flex");
  page.choose("three");
  await atRest();
  expect(page.offBy()).toBeLessThan(0.1);
});
