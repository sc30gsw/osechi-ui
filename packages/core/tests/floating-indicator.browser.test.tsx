import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { ended, endsByHand, framesDrawn, heldPartway } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { FloatingIndicator } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const names = ["one", "two", "three"] as const;
type Name = (typeof names)[number];

const widths = { one: 60, two: 100, three: 140 } as const;

function mounted(given: Partial<Library.FloatingIndicatorProps> = {}, initial?: Name) {
  const calls: string[] = [];
  const [parent, setParent] = createSignal<HTMLElement>();
  const [targets, setTargets] = createSignal<Partial<Record<Name, HTMLElement>>>({});
  const [chosen, setChosen] = createSignal(initial);
  const target = () => {
    const name = chosen();
    return name && targets()[name];
  };
  const host = document.createElement("div");
  document.body.append(host);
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
    isOver: (name: Name) => {
      const box = drawn().getBoundingClientRect();
      const over = button(name).getBoundingClientRect();
      return Math.abs(box.left - over.left) < 1 && Math.abs(box.width - over.width) < 1;
    },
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
