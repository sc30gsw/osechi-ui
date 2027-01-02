import { Portal } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { server, userEvent } from "vite-plus/test/browser";
import type { ExpandingStatusProps } from "#/src/ExpandingStatus.tsx";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";
import { inDrawnFrames, putTransitionAt } from "#/tests/support/in-drawn-frames.ts";

const { ExpandingStatus } = await import("#/dist/ExpandingStatus.jsx");

await builtStylesheetLoaded();

const theOne = (host: ParentNode, selector: string) => {
  const found = host.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`no ${selector}.`);
  return found;
};
const named = (host: HTMLElement, part: string) => theOne(host, `.osechi-ExpandingStatus-${part}`);

function mounted(props: ExpandingStatusProps = {}, start = "150px") {
  const hangUp = vi.fn();
  const host = drawn(() => (
    <>
      <div style={{ "padding-inline-start": start }}>
        <ExpandingStatus transitionDuration={40} {...props}>
          <ExpandingStatus.Target>Call 0:12</ExpandingStatus.Target>
          <ExpandingStatus.Details>
            <p>Calling the front desk about the delivery</p>
            <button onClick={hangUp}>Hang up</button>
          </ExpandingStatus.Details>
        </ExpandingStatus>
      </div>
      <button>Below</button>
    </>
  ));
  const buttons = [...host.querySelectorAll("button")];
  const byText = (text: string) => {
    const found = buttons.find((button) => button.textContent === text);
    if (found === undefined) throw new Error(`no button ${text}.`);
    return found;
  };
  return {
    host,
    hangUp,
    status: named(host, "root"),
    surface: named(host, "surface"),
    target: named(host, "target"),
    summary: named(host, "summary"),
    details: named(host, "details"),
    words: theOne(host, "p"),
    hang: byText("Hang up"),
    below: byText("Below"),
  };
}

const toTheNextControl = server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}";
const widthOf = (element: HTMLElement) => element.getBoundingClientRect().width;
const isMeasured = (surface: HTMLElement) =>
  inDrawnFrames(() => expect(surface.hasAttribute("data-measured"), "is measured").toBe(true));
const isOpen = (target: HTMLElement) => target.getAttribute("aria-expanded") === "true";
const opens = (target: HTMLElement) =>
  inDrawnFrames(() => expect(isOpen(target), "is open").toBe(true));
const closes = ({ target, details }: ReturnType<typeof mounted>) =>
  inDrawnFrames(() => {
    expect(isOpen(target)).toBe(false);
    expect(details.hidden).toBe(true);
  });
const stands = async (surface: HTMLElement) => {
  await inDrawnFrames(() => {
    flush();
    expect(surface.getAnimations()).toEqual([]);
  });
};

test("a press grows the status in place into a card, the page below stays where it is, and a second press makes it small again", async () => {
  const page = mounted();
  const { target, surface, details, summary, below } = page;
  await isMeasured(surface);
  const closedWidth = widthOf(surface);
  expect(closedWidth).toBeCloseTo(widthOf(summary), 0);
  const top = below.getBoundingClientRect().top;
  await userEvent.click(target);
  await opens(target);
  await inDrawnFrames(() => expect(widthOf(surface)).toBeCloseTo(widthOf(details), 0));
  await stands(surface);
  expect(widthOf(surface)).toBeGreaterThan(closedWidth);
  expect(surface.getBoundingClientRect().height).toBeCloseTo(
    details.getBoundingClientRect().height,
    0,
  );
  expect(below.getBoundingClientRect().top).toBe(top);
  expect(getComputedStyle(summary).opacity).toBe("0");
  target.click();
  await closes(page);
  await stands(surface);
  expect(widthOf(surface)).toBeCloseTo(closedWidth, 0);
});

test("the size moves through the values between, and a press on the way turns it round from where it is", async () => {
  const { target, surface, details } = mounted({ transitionDuration: 1000 });
  await isMeasured(surface);
  const closed = widthOf(surface);
  target.click();
  flush();
  await putTransitionAt(surface, "width", 200);
  expect(widthOf(surface)).toBeGreaterThan(closed + 20);
  expect(widthOf(surface)).toBeLessThan(widthOf(details));
  const before = widthOf(surface);
  target.click();
  flush();
  await putTransitionAt(surface, "width", 0);
  expect(Math.abs(widthOf(surface) - before)).toBeLessThan(40);
  await inDrawnFrames(() => expect(widthOf(surface)).toBeLessThan(before));
  expect(isOpen(target)).toBe(false);
});

test("Target keeps the focus as it opens, Tab goes on into the card, and Escape there gives the focus back", async () => {
  const page = mounted();
  const { target, hang } = page;
  target.focus();
  await userEvent.keyboard("{Enter}");
  await opens(target);
  expect(document.activeElement).toBe(target);
  await userEvent.keyboard(toTheNextControl);
  expect(document.activeElement).toBe(hang);
  await userEvent.keyboard("{Escape}");
  await closes(page);
  expect(document.activeElement).toBe(target);
});

test("a control in the card works and leaves it open, and a press beside it closes the card", async () => {
  const page = mounted({ defaultOpened: true });
  const { target, hang, hangUp, words } = page;
  await userEvent.click(hang);
  expect(hangUp).toHaveBeenCalledOnce();
  expect(isOpen(target)).toBe(true);
  await userEvent.click(words);
  await closes(page);
});

test("a press that selects text of the card leaves it open", async () => {
  const { target, words } = mounted({ defaultOpened: true });
  await opens(target);
  getSelection()?.selectAllChildren(words);
  words.click();
  flush();
  expect(isOpen(target)).toBe(true);
  getSelection()?.removeAllRanges();
});

test.each([
  { closeOnClickOutside: true, left: false },
  { closeOnClickOutside: false, left: true },
])(
  "with closeOnClickOutside $closeOnClickOutside a press outside leaves the card open: $left",
  async ({ closeOnClickOutside, left }) => {
    const page = mounted({ defaultOpened: true, closeOnClickOutside });
    await opens(page.target);
    await userEvent.click(page.below);
    flush();
    expect(isOpen(page.target)).toBe(left);
  },
);

test.each([
  { closeOnEscape: true, left: false },
  { closeOnEscape: false, left: true },
])(
  "with closeOnEscape $closeOnEscape Escape with the focus nowhere leaves the card open: $left",
  async ({ closeOnEscape, left }) => {
    const { target } = mounted({ defaultOpened: true, closeOnEscape });
    await opens(target);
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.keyboard("{Escape}");
    flush();
    expect(isOpen(target)).toBe(left);
  },
);

test("Escape on another control of the page leaves the card open", async () => {
  const { target, below } = mounted({ defaultOpened: true });
  await opens(target);
  below.focus();
  await userEvent.keyboard("{Escape}");
  flush();
  expect(isOpen(target)).toBe(true);
});

test("an app that holds opened is asked for each change, and two presses before it answers ask for both states", () => {
  const onChange = vi.fn();
  const { target } = mounted({ opened: false, onChange });
  target.click();
  target.click();
  expect(onChange.mock.calls).toEqual([[true], [false]]);
  expect(isOpen(target)).toBe(false);
});

test("onChange hears the status open, and not the change of a field in its card", async () => {
  const onChange = vi.fn();
  const host = drawn(() => (
    <ExpandingStatus transitionDuration={40} onChange={onChange}>
      <ExpandingStatus.Target>Call 0:12</ExpandingStatus.Target>
      <ExpandingStatus.Details>
        <input type="checkbox" aria-label="Mute" />
      </ExpandingStatus.Details>
    </ExpandingStatus>
  ));
  named(host, "target").click();
  await userEvent.click(theOne(host, "input"));
  expect(theOne(host, "input").matches(":checked")).toBe(true);
  expect(onChange.mock.calls).toEqual([[true]]);
});

test("the closed card takes no focus, and the open one is a region with the name of the short content", async () => {
  const { target, details } = mounted();
  expect(details.hidden).toBe(true);
  expect(details.inert).toBe(true);
  target.click();
  await opens(target);
  flush();
  expect(details.inert).toBe(false);
  expect(details.getAttribute("role")).toBe("region");
  expect(document.getElementById(details.getAttribute("aria-labelledby") ?? "")).toBe(target);
  expect(target.getAttribute("aria-controls")).toBe(details.id);
});

test.each([{ start: "0px" }, { start: "calc(100vw - 110px)" }])(
  "a card whose status stands $start from the start lies inside the sides of the screen",
  async ({ start }) => {
    const { surface } = mounted({ defaultOpened: true }, start);
    await inDrawnFrames(() => expect(widthOf(surface)).toBeGreaterThan(200));
    await stands(surface);
    await inDrawnFrames(() => {
      const { left, right } = surface.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(7);
      expect(right).toBeLessThanOrEqual(document.documentElement.clientWidth - 7);
    });
  },
);

test.each([{ position: "top" }, { position: "bottom" }] as const)(
  "at the $position edge it stays fixed in the middle and grows away from the edge",
  async ({ position }) => {
    const { surface, status, target, hang } = mounted({ position });
    await isMeasured(surface);
    const closed = surface.getBoundingClientRect();
    const center = (box: DOMRect) => (box.left + box.right) / 2;
    expect(getComputedStyle(status).position).toBe("fixed");
    expect(center(closed)).toBeCloseTo(document.documentElement.clientWidth / 2, 0);
    target.click();
    await inDrawnFrames(() => expect(widthOf(surface)).toBeGreaterThan(200));
    await stands(surface);
    const open = surface.getBoundingClientRect();
    expect(open[position]).toBeCloseTo(closed[position], 0);
    const control = hang.getBoundingClientRect();
    expect(control.top).toBeGreaterThan(open.top);
    expect(control.bottom).toBeLessThan(open.bottom);
    expect(center(open)).toBeCloseTo(center(closed), 0);
  },
);

test("new short content changes the width of the closed status", async () => {
  const [time, setTime] = createSignal("0:12");
  const host = drawn(() => (
    <ExpandingStatus transitionDuration={40}>
      <ExpandingStatus.Target>{time()}</ExpandingStatus.Target>
      <ExpandingStatus.Details>Details</ExpandingStatus.Details>
    </ExpandingStatus>
  ));
  const surface = named(host, "surface");
  await isMeasured(surface);
  const before = widthOf(surface);
  setTime("Twelve minutes of a call");
  await inDrawnFrames(() => expect(widthOf(surface)).toBeGreaterThan(before + 40));
});

test("the content that leaves is gone well before the surface has its new size, so the two never read as one", async () => {
  const { target, surface, summary, details } = mounted({ transitionDuration: 1000 });
  await isMeasured(surface);
  const fadeOf = (element: HTMLElement) => parseFloat(getComputedStyle(element).transitionDuration);
  target.click();
  await inDrawnFrames(() => {
    flush();
    expect([fadeOf(summary), fadeOf(details)]).toEqual([0.4, 1]);
  });
  await opens(target);
  target.click();
  flush();
  expect([fadeOf(summary), fadeOf(details)]).toEqual([1, 0.4]);
});

const leftOf = (element: HTMLElement) => element.getBoundingClientRect().left;

test("the closed status stands where the page puts it, also at the side of the screen and in content that scrolls sideways", async () => {
  const atTheSide = mounted({}, "0px");
  await isMeasured(atTheSide.surface);
  await stands(atTheSide.surface);
  expect(leftOf(atTheSide.surface)).toBeCloseTo(leftOf(atTheSide.status), 0);
  const host = drawn(() => (
    <div style={{ width: "200px", overflow: "auto" }}>
      <div style={{ width: "4000px", "padding-inline-start": "3000px" }}>
        <ExpandingStatus>
          <ExpandingStatus.Target>Call</ExpandingStatus.Target>
          <ExpandingStatus.Details>Details</ExpandingStatus.Details>
        </ExpandingStatus>
      </div>
    </div>
  ));
  const surface = named(host, "surface");
  await isMeasured(surface);
  await stands(surface);
  expect(leftOf(surface)).toBeCloseTo(leftOf(named(host, "root")), 0);
});

test("an open card follows its status when the page moves it, and stays inside the sides of the screen", async () => {
  const [start, setStart] = createSignal("150px");
  const host = drawn(() => (
    <div style={{ "padding-inline-start": start() }}>
      <ExpandingStatus transitionDuration={40} defaultOpened>
        <ExpandingStatus.Target>Call 0:12</ExpandingStatus.Target>
        <ExpandingStatus.Details>Calling the front desk about the delivery</ExpandingStatus.Details>
      </ExpandingStatus>
    </div>
  ));
  const surface = named(host, "surface");
  const end = document.documentElement.clientWidth;
  await isMeasured(surface);
  for (const place of ["0px", `${end - 110}px`, "120px"]) {
    setStart(place);
    flush();
    await inDrawnFrames(() => {
      const { left, right } = surface.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(7);
      expect(right).toBeLessThanOrEqual(end - 7);
    });
  }
});

test("a new style string from the app leaves the open card in its place inside the screen", async () => {
  const [style, setStyle] = createSignal("margin-block: 0");
  const host = drawn(() => (
    <ExpandingStatus transitionDuration={0} defaultOpened style={style()}>
      <ExpandingStatus.Target>Call 0:12</ExpandingStatus.Target>
      <ExpandingStatus.Details>Calling the front desk about the delivery</ExpandingStatus.Details>
    </ExpandingStatus>
  ));
  const surface = named(host, "surface");
  await inDrawnFrames(() => expect(leftOf(surface)).toBeCloseTo(8, 0));
  setStyle("margin-block: 1px");
  flush();
  await new Promise(requestAnimationFrame);
  await stands(surface);
  expect(widthOf(surface)).toBeGreaterThan(200);
  expect(leftOf(surface)).toBeCloseTo(8, 0);
});

test("a press and an Escape in a Portal that the card renders are not the card's", async () => {
  const host = drawn(() => (
    <ExpandingStatus defaultOpened closeOnClickOutside={false}>
      <ExpandingStatus.Target>Call</ExpandingStatus.Target>
      <ExpandingStatus.Details>
        Details
        <Portal>
          <p id="in-a-portal" tabindex="-1">
            Elsewhere
          </p>
        </Portal>
      </ExpandingStatus.Details>
    </ExpandingStatus>
  ));
  const elsewhere = theOne(document, "#in-a-portal");
  elsewhere.click();
  flush();
  expect(isOpen(named(host, "target"))).toBe(true);
  elsewhere.focus();
  await userEvent.keyboard("{Escape}");
  flush();
  expect(isOpen(named(host, "target"))).toBe(true);
});

test("an open card lies above the statuses that come after it, until it is small again", async () => {
  const host = drawn(() => (
    <>
      {["One", "Two"].map((name) => (
        <div style={{ "padding-inline-start": "150px" }}>
          <ExpandingStatus transitionDuration={300}>
            <ExpandingStatus.Target>{name}</ExpandingStatus.Target>
            <ExpandingStatus.Details>
              <div style={{ width: "200px", height: "120px" }}>Details of {name}</div>
            </ExpandingStatus.Details>
          </ExpandingStatus>
        </div>
      ))}
    </>
  ));
  const [first, second] = host.querySelectorAll<HTMLElement>(".osechi-ExpandingStatus-root");
  if (first === undefined || second === undefined) throw new Error("no two statuses.");
  const isCovered = () => {
    const { left, right, top, bottom } = second.getBoundingClientRect();
    const seen = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    return first.contains(seen);
  };
  expect(isCovered()).toBe(false);
  const surface = named(first, "surface");
  named(first, "target").click();
  await inDrawnFrames(() => expect(widthOf(surface)).toBeGreaterThan(200));
  await stands(surface);
  expect(isCovered()).toBe(true);
  named(first, "target").click();
  flush();
  await putTransitionAt(surface, "height", 20);
  expect(isCovered()).toBe(true);
  await inDrawnFrames(() => expect(isCovered()).toBe(false));
});

test("a card that is open at first is drawn open, with the page below where the closed status leaves it", async () => {
  const closed = mounted();
  await isMeasured(closed.surface);
  const gapOf = ({ below, status }: ReturnType<typeof mounted>) =>
    below.getBoundingClientRect().top - status.getBoundingClientRect().top;
  const gap = gapOf(closed);
  const page = mounted({ defaultOpened: true, transitionDuration: 2000 });
  for (let frame = 0; frame < 6; frame += 1) {
    expect(gapOf(page)).toBeCloseTo(gap, 0);
    expect(widthOf(page.surface) < 200 && page.surface.hasAttribute("data-measured")).toBe(false);
    await new Promise(requestAnimationFrame);
  }
  expect(widthOf(page.surface)).toBeCloseTo(widthOf(page.details), 0);
});

test("a press that starts on a control and is let go beside it leaves the card open", async () => {
  const { target, hang, words, hangUp, details } = mounted({ defaultOpened: true });
  hang.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  details.click();
  flush();
  expect(hangUp).not.toHaveBeenCalled();
  expect(isOpen(target)).toBe(true);
  words.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  words.click();
  flush();
  expect(isOpen(target)).toBe(false);
});

test("a press in the card of a status inside another card closes the inner one only", () => {
  const host = drawn(() => (
    <ExpandingStatus defaultOpened>
      <ExpandingStatus.Target>Outer</ExpandingStatus.Target>
      <ExpandingStatus.Details id="outer">
        <ExpandingStatus defaultOpened>
          <ExpandingStatus.Target>Inner</ExpandingStatus.Target>
          <ExpandingStatus.Details>
            <p>Inner details</p>
          </ExpandingStatus.Details>
        </ExpandingStatus>
      </ExpandingStatus.Details>
    </ExpandingStatus>
  ));
  theOne(host, "p").click();
  flush();
  expect(
    [...host.querySelectorAll("[aria-expanded]")].map((one) => isOpen(one as HTMLElement)),
  ).toEqual([true, false]);
});

test("the app can keep the open card inert, and without a Target the card names nothing that is not there", async () => {
  const host = drawn(() => (
    <ExpandingStatus defaultOpened>
      <ExpandingStatus.Details inert>Details</ExpandingStatus.Details>
    </ExpandingStatus>
  ));
  const details = named(host, "details");
  expect(details.inert).toBe(true);
  expect(details.hasAttribute("aria-labelledby")).toBe(false);
});

test("without Details an open status keeps showing its short content", () => {
  const host = drawn(() => (
    <ExpandingStatus defaultOpened>
      <ExpandingStatus.Target>Call</ExpandingStatus.Target>
    </ExpandingStatus>
  ));
  expect(getComputedStyle(named(host, "summary")).opacity).toBe("1");
});

test.each([{ first: true }, { first: false }])(
  "Escape with the focus nowhere makes the innermost open status small first, open at first: $first",
  async ({ first }) => {
    const host = drawn(() => (
      <ExpandingStatus defaultOpened={first}>
        <ExpandingStatus.Target>Outer</ExpandingStatus.Target>
        <ExpandingStatus.Details>
          <ExpandingStatus defaultOpened={first}>
            <ExpandingStatus.Target>Inner</ExpandingStatus.Target>
            <ExpandingStatus.Details>Inner details</ExpandingStatus.Details>
          </ExpandingStatus>
        </ExpandingStatus.Details>
      </ExpandingStatus>
    ));
    const targets = [...host.querySelectorAll<HTMLElement>("[aria-expanded]")];
    for (const target of first ? [] : targets) {
      target.click();
      flush();
    }
    expect(targets.map(isOpen)).toEqual([true, true]);
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.keyboard("{Escape}");
    flush();
    expect(targets.map(isOpen)).toEqual([true, false]);
    await userEvent.keyboard("{Escape}");
    flush();
    expect(targets.map(isOpen)).toEqual([false, false]);
  },
);

test.each([{ side: "left" }, { side: "right" }] as const)(
  "an open card at the $side side stays inside the screen when its status gets narrower",
  async ({ side }) => {
    const [text, setText] = createSignal("Uploading 3 of 8 photos to the garden album");
    const host = drawn(() => (
      <div style={{ "text-align": side }}>
        <ExpandingStatus transitionDuration={0} defaultOpened>
          <ExpandingStatus.Target>{text()}</ExpandingStatus.Target>
          <ExpandingStatus.Details>
            <div style={{ width: "200px" }}>Details</div>
          </ExpandingStatus.Details>
        </ExpandingStatus>
      </div>
    ));
    const surface = named(host, "surface");
    await isMeasured(surface);
    const wide = widthOf(named(host, "summary"));
    setText("Done");
    await inDrawnFrames(() => expect(widthOf(named(host, "root"))).toBeLessThan(wide / 2));
    await inDrawnFrames(() => {
      const { left, right } = surface.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(7);
      expect(right).toBeLessThanOrEqual(document.documentElement.clientWidth - 7);
    });
  },
);

test("Details that load while the status is open leave the short content in sight, and the surface grows to their size once they are there", async () => {
  const { promise, resolve } = Promise.withResolvers<string>();
  const host = drawn(() => {
    const words = createMemo(() => promise);
    return (
      <div style={{ "padding-inline-start": "150px" }}>
        <ExpandingStatus transitionDuration={0}>
          <ExpandingStatus.Target>Call</ExpandingStatus.Target>
          <Loading>
            <ExpandingStatus.Details>
              <div style={{ width: "200px", height: "80px" }}>{words()}</div>
            </ExpandingStatus.Details>
          </Loading>
        </ExpandingStatus>
      </div>
    );
  });
  const surface = named(host, "surface");
  await isMeasured(surface);
  named(host, "target").click();
  await opens(named(host, "target"));
  await new Promise(requestAnimationFrame);
  expect(host.querySelector(".osechi-ExpandingStatus-details")).toBeNull();
  expect(getComputedStyle(named(host, "summary")).opacity).toBe("1");
  resolve("The words of the call");
  await inDrawnFrames(() => expect(widthOf(surface)).toBeGreaterThan(200));
  expect(widthOf(surface)).toBeCloseTo(widthOf(named(host, "details")), 0);
});

test("a Target or Details that is made again under an open card neither moves nor resizes the surface", async () => {
  const [target, setTarget] = createSignal(1);
  const [details, setDetails] = createSignal(1);
  const host = drawn(() => (
    <ExpandingStatus transitionDuration={0} defaultOpened>
      <Show when={target()} keyed>
        {(count) => <ExpandingStatus.Target>Call {count}</ExpandingStatus.Target>}
      </Show>
      <Show when={details()} keyed>
        {(count) => (
          <ExpandingStatus.Details>
            <div style={{ width: "200px" }}>Details {count}</div>
          </ExpandingStatus.Details>
        )}
      </Show>
    </ExpandingStatus>
  ));
  const surface = named(host, "surface");
  await inDrawnFrames(() => expect(leftOf(surface)).toBeCloseTo(8, 0));
  const width = widthOf(surface);
  for (const makeAgain of [() => setTarget(2), () => setDetails(2)]) {
    makeAgain();
    for (let frame = 0; frame < 6; frame += 1) {
      flush();
      expect(Math.abs(leftOf(surface) - 8)).toBeLessThan(3);
      expect(Math.abs(widthOf(surface) - width)).toBeLessThan(3);
      await new Promise(requestAnimationFrame);
    }
  }
});

test("an open card follows its status in an iframe that is narrower than the page around it", async () => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "display: block; margin-inline-start: 50px; width: 360px; height: 300px";
  document.body.append(frame);
  const inside = frame.contentDocument;
  if (inside === null) throw new Error("no document in the frame.");
  for (const sheet of document.querySelectorAll("style, link[rel=stylesheet]")) {
    inside.head.append(inside.importNode(sheet, true));
  }
  const [start, setStart] = createSignal("80px");
  const host = drawn(() => (
    <div style={{ "padding-inline-start": start() }}>
      <ExpandingStatus transitionDuration={0} defaultOpened>
        <ExpandingStatus.Target>Call</ExpandingStatus.Target>
        <ExpandingStatus.Details>
          <div style={{ width: "200px" }}>Details</div>
        </ExpandingStatus.Details>
      </ExpandingStatus>
    </div>
  ));
  inside.body.append(host);
  const surface = named(host, "surface");
  const stays = () => expect(leftOf(surface)).toBeCloseTo(8, 0);
  await inDrawnFrames(stays);
  for (let turn = 0; turn < 6; turn += 1) await new Promise(requestAnimationFrame);
  setStart("40px");
  flush();
  for (let turn = 0; turn < 6; turn += 1) await new Promise(requestAnimationFrame);
  await inDrawnFrames(stays);
  frame.remove();
});

test("a card in a zoomed part of the page stays inside the left side of the screen", async () => {
  const host = drawn(() => (
    <div style={{ zoom: "1.5" }}>
      <ExpandingStatus transitionDuration={0} defaultOpened>
        <ExpandingStatus.Target>Call</ExpandingStatus.Target>
        <ExpandingStatus.Details>
          <div style={{ width: "180px" }}>Details</div>
        </ExpandingStatus.Details>
      </ExpandingStatus>
    </div>
  ));
  const surface = named(host, "surface");
  await inDrawnFrames(() => expect(widthOf(surface)).toBeGreaterThan(270));
  await inDrawnFrames(() => expect(leftOf(surface)).toBeCloseTo(8, 0));
});

test("a card that is open at first hides the short content once it is measured, and the content fades back in when the card closes", async () => {
  const { summary, surface, target } = mounted({ defaultOpened: true, transitionDuration: 1000 });
  await isMeasured(surface);
  for (let turn = 0; turn < 4; turn += 1) {
    flush();
    expect(getComputedStyle(summary).opacity).toBe("0");
    await new Promise(requestAnimationFrame);
  }
  target.click();
  flush();
  await putTransitionAt(summary, "opacity", 300);
  expect(Number(getComputedStyle(summary).opacity)).toBeGreaterThan(0);
  expect(Number(getComputedStyle(summary).opacity)).toBeLessThan(1);
});

test("the ref an app gives to ExpandingStatus, its Target or its Details is called once, with its root", () => {
  const given: Element[] = [];
  const ref = (element: Element) => given.push(element);
  drawn(() => (
    <ExpandingStatus ref={ref}>
      <ExpandingStatus.Target ref={ref}>Call 0:12</ExpandingStatus.Target>
      <ExpandingStatus.Details ref={ref}>Calling the front desk</ExpandingStatus.Details>
    </ExpandingStatus>
  ));
  const partOf = (element: Element) =>
    [...element.classList].find((name) => name.startsWith("osechi-ExpandingStatus")) ?? "";
  expect(given.map(partOf).toSorted((one, other) => one.localeCompare(other))).toEqual([
    "osechi-ExpandingStatus-root",
    "osechi-ExpandingStatusDetails-root",
    "osechi-ExpandingStatusTarget-root",
  ]);
});
