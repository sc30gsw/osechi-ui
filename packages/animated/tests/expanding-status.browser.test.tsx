import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { ExpandingStatusProps } from "#/src/ExpandingStatus.tsx";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { ExpandingStatus } = await import("#/dist/ExpandingStatus.jsx");

await builtStylesheetLoaded();

const named = (host: HTMLElement, part: string) => {
  const found = host.querySelector<HTMLElement>(`.osechi-ExpandingStatus-${part}`);
  if (found === null) throw new Error(`no ${part}.`);
  return found;
};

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
    words: host.querySelector("p") as HTMLElement,
    hang: byText("Hang up"),
    below: byText("Below"),
  };
}

const widthOf = (element: HTMLElement) => element.getBoundingClientRect().width;
const isOpen = (target: HTMLElement) => target.getAttribute("aria-expanded") === "true";
const opens = (target: HTMLElement) => vi.waitFor(() => expect(isOpen(target)).toBe(true));
const closes = ({ target, details }: ReturnType<typeof mounted>) =>
  vi.waitFor(() => {
    expect(isOpen(target)).toBe(false);
    expect(details.hidden).toBe(true);
  });
const stands = async (surface: HTMLElement) => {
  await vi.waitFor(() => {
    flush();
    expect(surface.getAnimations()).toEqual([]);
  });
};

test("a press grows the status in place into a card, the page below stays where it is, and a second press makes it small again", async () => {
  const page = mounted();
  const { target, surface, details, summary, below } = page;
  await vi.waitFor(() => expect(surface.hasAttribute("data-measured")).toBe(true));
  const closedWidth = widthOf(surface);
  expect(closedWidth).toBeCloseTo(widthOf(summary), 0);
  const top = below.getBoundingClientRect().top;
  await userEvent.click(target);
  await opens(target);
  await vi.waitFor(() => expect(widthOf(surface)).toBeCloseTo(widthOf(details), 0));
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
  await vi.waitFor(() => expect(surface.hasAttribute("data-measured")).toBe(true));
  const closed = widthOf(surface);
  target.click();
  await vi.waitFor(() => {
    expect(widthOf(surface)).toBeGreaterThan(closed + 20);
    expect(widthOf(surface)).toBeLessThan(widthOf(details));
  });
  const before = widthOf(surface);
  target.click();
  flush();
  expect(Math.abs(widthOf(surface) - before)).toBeLessThan(40);
  await vi.waitFor(() => expect(widthOf(surface)).toBeLessThan(before), { timeout: 2000 });
  expect(isOpen(target)).toBe(false);
});

test("Target keeps the focus as it opens, Tab goes on into the card, and Escape there gives the focus back", async () => {
  const page = mounted();
  const { target, hang } = page;
  target.focus();
  await userEvent.keyboard("{Enter}");
  await opens(target);
  expect(document.activeElement).toBe(target);
  hang.focus();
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
  const onOpenedChange = vi.fn();
  const { target } = mounted({ opened: false, onOpenedChange });
  target.click();
  target.click();
  expect(onOpenedChange.mock.calls).toEqual([[true], [false]]);
  expect(isOpen(target)).toBe(false);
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

test.each([{ start: "0px" }, { start: "4000px" }])(
  "a card whose status stands $start from the start lies inside the sides of the screen",
  async ({ start }) => {
    const { surface } = mounted(
      { defaultOpened: true },
      start === "0px" ? start : "calc(100vw - 110px)",
    );
    await vi.waitFor(() => expect(widthOf(surface)).toBeGreaterThan(200));
    await stands(surface);
    await vi.waitFor(() => {
      const { left, right } = surface.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(7);
      expect(right).toBeLessThanOrEqual(document.documentElement.clientWidth - 7);
    });
  },
);

test.each([{ position: "top" }, { position: "bottom" }] as const)(
  "at the $position edge it stays fixed in the middle and grows away from the edge",
  async ({ position }) => {
    const { surface, status, target } = mounted({ position });
    await vi.waitFor(() => expect(surface.hasAttribute("data-measured")).toBe(true));
    const closed = surface.getBoundingClientRect();
    const center = (box: DOMRect) => (box.left + box.right) / 2;
    expect(getComputedStyle(status).position).toBe("fixed");
    expect(center(closed)).toBeCloseTo(document.documentElement.clientWidth / 2, 0);
    target.click();
    await vi.waitFor(() => expect(widthOf(surface)).toBeGreaterThan(200));
    await stands(surface);
    const open = surface.getBoundingClientRect();
    expect(open[position]).toBeCloseTo(closed[position], 0);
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
  await vi.waitFor(() => expect(surface.hasAttribute("data-measured")).toBe(true));
  const before = widthOf(surface);
  setTime("Twelve minutes of a call");
  await vi.waitFor(() => expect(widthOf(surface)).toBeGreaterThan(before + 40));
});

test("the content that leaves is gone well before the surface has its new size, so the two never read as one", async () => {
  const { target, surface, summary, details } = mounted({ transitionDuration: 1000 });
  await vi.waitFor(() => expect(surface.hasAttribute("data-measured")).toBe(true));
  const fadeOf = (element: HTMLElement) => parseFloat(getComputedStyle(element).transitionDuration);
  target.click();
  flush();
  expect([fadeOf(summary), fadeOf(details)]).toEqual([0.4, 1]);
  await opens(target);
  target.click();
  flush();
  expect([fadeOf(summary), fadeOf(details)]).toEqual([1, 0.4]);
});
