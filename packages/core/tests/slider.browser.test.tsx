import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterAll, afterEach, beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { DirectionProvider, Input, Slider } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];
const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;

beforeAll(async () => {
  await new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
    document.head.append(stylesheet);
  });
});

afterAll(() => stylesheet.remove());

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "228px";
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const one = (selector: string) => {
    const found = host.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`${selector} is not on the page.`);
    return found;
  };
  const thumb = one('[role="slider"]');
  const track = one(".osechi-Slider-trackContainer");
  const mouse = async (type: string, on: Element, share: number) => {
    const { left, top, width, height } = track.getBoundingClientRect();
    const isVertical = height > width;
    on.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: left + (isVertical ? width / 2 : width * share),
        clientY: top + (isVertical ? height * share : height / 2),
      }),
    );
    await nextFrame();
    flush();
  };
  return {
    host,
    one,
    thumb,
    track,
    now: () => thumb.getAttribute("aria-valuenow"),
    press: (share: number, on: Element = track) => mouse("mousedown", on, share),
    move: (share: number) => mouse("mousemove", document.body, share),
    release: () => mouse("mouseup", document.body, 0),
    keys: async (keys: string) => {
      thumb.focus();
      await userEvent.keyboard(keys);
      flush();
    },
  };
}

function heardFrom() {
  const calls: string[] = [];
  return {
    calls,
    onChange: (value: number) => void calls.push(`change ${value}`),
    onChangeEnd: (value: number) => void calls.push(`end ${value}`),
  };
}

test("a drag moves the value with the pointer and ends once, when it is let go", async () => {
  const { calls, ...handlers } = heardFrom();
  const { press, move, release, now, one, thumb } = mounted(() => (
    <Slider defaultValue={20} {...handlers} />
  ));
  await press(0.5);
  expect([now(), document.activeElement?.contains(thumb)]).toEqual(["50", true]);
  expect(one(".osechi-Slider-label").textContent, "the label of a drag").toBe("50");
  await move(0.75);
  await move(3);
  await release();
  expect(calls).toEqual(["change 50", "change 75", "change 100", "end 100"]);
});

test("a press on the thumb and on the value the slider has ends with that value", async () => {
  const { calls, ...handlers } = heardFrom();
  const { press, release, thumb } = mounted(() => <Slider defaultValue={50} {...handlers} />);
  await press(0.5, thumb);
  await release();
  expect(calls).toEqual(["end 50"]);
});

test("a value the app refuses stays, and the drag still ends with what was asked for", async () => {
  const { calls, ...handlers } = heardFrom();
  const { press, release, now, keys } = mounted(() => <Slider value={10} {...handlers} />);
  await press(0.5);
  await release();
  await keys("{ArrowRight}");
  expect([now(), calls]).toEqual(["10", ["change 50", "end 50", "change 11", "end 11"]]);
});

test.each([
  ["{ArrowRight}", 51],
  ["{ArrowUp}", 51],
  ["{ArrowLeft}", 49],
  ["{ArrowDown}", 49],
  ["{Shift>}{ArrowUp}{/Shift}", 60],
  ["{PageUp}", 60],
  ["{PageDown}", 40],
  ["{Home}", 0],
  ["{End}", 100],
])("%s moves 50 to %d", async (pressed, value) => {
  const { calls, ...handlers } = heardFrom();
  const { keys } = mounted(() => <Slider defaultValue={50} {...handlers} />);
  await keys(pressed);
  expect(calls).toEqual([`change ${value}`, `end ${value}`]);
});

test("from right to left, the arrows and the pointer go the other way", async () => {
  const { press, release, keys, now, host } = mounted(() => (
    <DirectionProvider initialDirection="rtl" detectDirection={false}>
      <div dir="rtl">
        <Slider defaultValue={50} />
      </div>
    </DirectionProvider>
  ));
  await keys("{ArrowRight}");
  expect(now()).toBe("49");
  await press(0.25);
  await release();
  expect(now()).toBe("75");
  const thumb = host.querySelector('[role="slider"]')?.getBoundingClientRect();
  const middle = (thumb?.left ?? 0) + (thumb?.width ?? 0) / 2 - host.getBoundingClientRect().left;
  expect(middle, "the thumb is where the press was").toBeCloseTo(12 + 204 / 4, 0);
});

test("a vertical slider counts from the bottom", async () => {
  const { press, release, now, thumb, track } = mounted(() => <Slider orientation="vertical" />);
  await press(0.25);
  await release();
  expect(now()).toBe("75");
  const box = thumb.getBoundingClientRect();
  const area = track.getBoundingClientRect();
  expect(box.top + box.height / 2 - area.top).toBeCloseTo(area.height / 4, 0);
});

test("the values of marks are the only ones restrictToMarks lets the user reach", async () => {
  const { calls, ...handlers } = heardFrom();
  const { press, release, keys } = mounted(() => (
    <Slider
      restrictToMarks
      max={80}
      domain={[0, 100]}
      marks={[{ value: 90 }, { value: 60, hidden: true }, { value: 10 }]}
      defaultValue={30}
      {...handlers}
    />
  ));
  await press(0.99);
  await release();
  await keys("{Home}{ArrowUp}{ArrowUp}");
  expect(calls).toEqual([
    "change 60",
    "end 60",
    "change 10",
    "end 10",
    "change 60",
    "end 60",
    "end 60",
  ]);
});

test("a disabled slider takes no press, no key and no Tab, alone or in a disabled fieldset", async () => {
  const { calls, ...handlers } = heardFrom();
  const [disabled, setDisabled] = createSignal(false);
  const { press, release, thumb, host } = mounted(() => (
    <fieldset disabled={disabled()}>
      <Slider defaultValue={50} {...handlers} disabled={!disabled()} />
    </fieldset>
  ));
  for (const inAFieldset of [false, true]) {
    setDisabled(inAFieldset);
    flush();
    await press(0.1);
    await release();
    thumb.focus();
    if (inAFieldset) expect(document.activeElement, "the thumb takes no focus").not.toBe(thumb);
    host
      .querySelector<HTMLElement>(".osechi-Slider-root")
      ?.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
  }
  expect(calls).toEqual([]);
});

function rulesOf(list: CSSRuleList, holds: string): string[] {
  return [...list].flatMap((rule) => {
    if (rule instanceof CSSLayerBlockRule) {
      return rulesOf(rule.cssRules, holds).map((inner) => `@layer ${rule.name} { ${inner} }`);
    }
    return rule instanceof CSSStyleRule && rule.cssText.includes(holds) ? [rule.cssText] : [];
  });
}

test("a slider that is switched off during a drag shows that it takes none, also where the stylesheet of another component repeats the cursor of a drag", async () => {
  const [disabled, setDisabled] = createSignal(false);
  const { press, release, thumb } = mounted(() => <Slider disabled={disabled()} />);
  const dragged = rulesOf(stylesheet.sheet?.cssRules ?? new CSSStyleSheet().cssRules, "grabbing");
  expect(dragged).not.toEqual([]);
  const other = document.head.appendChild(document.createElement("style"));
  cleanups.push(() => other.remove());
  other.textContent = dragged.join("\n");
  await press(0.5);
  expect(getComputedStyle(thumb).cursor).toBe("grabbing");
  setDisabled(true);
  flush();
  expect([thumb.hasAttribute("data-dragging"), getComputedStyle(thumb).cursor]).toEqual([
    true,
    "not-allowed",
  ]);
  await release();
});

test("the thumb of a slider in a disabled fieldset shows that it takes no drag, also during one", async () => {
  const [disabled, setDisabled] = createSignal(false);
  const { press, release, thumb } = mounted(() => (
    <fieldset disabled={disabled()}>
      <Slider />
    </fieldset>
  ));
  await press(0.5);
  expect(getComputedStyle(thumb).cursor).toBe("grabbing");
  setDisabled(true);
  flush();
  expect(getComputedStyle(thumb).cursor).toBe("not-allowed");
  await release();
  expect(getComputedStyle(thumb).cursor).toBe("not-allowed");
});

test("a handler that stops the key's way up leaves it to the slider, and one that prevents it does not", async () => {
  const { calls, ...handlers } = heardFrom();
  const { keys } = mounted(() => (
    <Slider
      defaultValue={50}
      {...handlers}
      onKeyDown={(event) => {
        calls.push(`root ${event.key}`);
        if (event.key === "Home") event.preventDefault();
      }}
      thumbProps={{
        onKeyDown: (event) => {
          if (event.key === "End") event.stopPropagation();
          if (event.key === "PageUp") event.preventDefault();
        },
      }}
    />
  ));
  await keys("{End}{Home}{PageUp}");
  expect(calls).toEqual(["change 100", "end 100", "root Home", "root PageUp"]);
});

test("the label shows on hover and on focus, and leaves again", async () => {
  const { host, track, thumb } = mounted(() => <Slider defaultValue={5} label={(v) => `${v}%`} />);
  const label = () => host.querySelector(".osechi-Slider-label")?.textContent;
  expect(label()).toBeUndefined();
  await userEvent.hover(track);
  await expect.poll(label).toBe("5%");
  await userEvent.unhover(track);
  await expect.poll(label).toBeUndefined();
  thumb.focus();
  flush();
  await expect.poll(label).toBe("5%");
  thumb.blur();
  flush();
  await expect.poll(label).toBeUndefined();
});

test("the thumb of a thin slider glows under the mouse, more during a drag, and not while it is switched off", async () => {
  await commands.emulateReducedMotion(true);
  onTestFinished(() => commands.emulateReducedMotion(false));
  const [isOff, setIsOff] = createSignal(false);
  const [isFieldsetOff, setIsFieldsetOff] = createSignal(false);
  const { press, release, thumb } = mounted(() => (
    <fieldset disabled={isFieldsetOff()}>
      <div>
        <Slider aria-label="Volume" look="thin" defaultValue={50} disabled={isOff()} />
      </div>
    </fieldset>
  ));
  const glow = () => {
    const shadow = getComputedStyle(thumb, "::before").boxShadow;
    const [, around] = shadow.matchAll(/0px 0px 0px ([\d.]+)px/g);
    return Number(around?.[1]);
  };
  expect(glow(), "at rest").toBe(0);
  await userEvent.hover(thumb);
  await expect.poll(glow, { message: "under the mouse" }).toBe(2);
  await press(0.5);
  await expect.poll(glow, { message: "during a drag" }).toBe(4);
  await release();
  await expect.poll(glow, { message: "after the drag" }).toBe(2);
  setIsOff(true);
  flush();
  expect(glow(), "disabled").toBe(0);
  setIsOff(false);
  setIsFieldsetOff(true);
  flush();
  expect(glow(), "in a disabled fieldset").toBe(0);
});

test("a tabindex of the app stays on the root", () => {
  const { thumb } = mounted(() => <Slider tabindex={0} />);
  expect(thumb.closest(".osechi-Slider-root")?.getAttribute("tabindex")).toBe("0");
});

test("the label and the messages of an Input.Wrapper name and describe the thumb", () => {
  const { thumb } = mounted(() => (
    <Input.Wrapper label="Volume" description="In percent">
      <Slider />
    </Input.Wrapper>
  ));
  const textOf = (attribute: string) =>
    (thumb.getAttribute(attribute) ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent)
      .join(" ");
  expect([textOf("aria-labelledby"), textOf("aria-describedby")]).toEqual(["Volume", "In percent"]);
});

test("in an Input.Wrapper, the thumb keeps the id of thumbProps and the label marks no required field", () => {
  const { thumb, host } = mounted(() => (
    <Input.Wrapper label="Volume" description="In percent">
      <Slider thumbProps={{ id: "volume" }} />
    </Input.Wrapper>
  ));
  expect(thumb.id).toBe("volume");
  expect(host.querySelector(".osechi-InputWrapper-required")).toBeNull();
});

test("a press on a slider that is cut off by the area around it does not scroll that area", async () => {
  const { press, release, one, now } = mounted(() => (
    <div data-testid="area" style={{ height: "40px", overflow: "auto" }}>
      <div style={{ height: "30px" }} />
      <Slider label={null} />
      <div style={{ height: "300px" }} />
    </div>
  ));
  await nextFrame();
  await press(0.5);
  await release();
  expect([now(), one('[data-testid="area"]').scrollTop]).toEqual(["50", 0]);
});

test("a click on the thumb reaches the thumb's own handler and nothing around the slider", async () => {
  const heard: string[] = [];
  const { thumb, host } = mounted(() => (
    <div onClick={() => heard.push("around")}>
      <Slider thumbProps={{ onClick: () => heard.push("thumb") }} />
      <button type="button">Beside</button>
    </div>
  ));
  await userEvent.click(thumb);
  expect(heard).toEqual(["thumb"]);
  await userEvent.click(host.querySelectorAll("button")[0]);
  expect(heard).toEqual(["thumb", "around"]);
});

test("a slider with no thumbProps and no marks takes a click on its thumb and draws no mark", async () => {
  const errors: unknown[] = [];
  const failed = (event: ErrorEvent) => errors.push(event.error);
  window.addEventListener("error", failed);
  cleanups.push(() => window.removeEventListener("error", failed));
  const { thumb, host } = mounted(() => <Slider />);
  await userEvent.click(thumb);
  expect(errors).toEqual([]);
  expect(host.querySelectorAll(".osechi-Slider-markWrapper").length).toBe(0);
});

test("the thumb's own ref gets the thumb, and a key on the slider around it moves the value and the focus to the thumb", async () => {
  const given: Element[] = [];
  const { thumb, now, one } = mounted(() => (
    <Slider defaultValue={20} thumbProps={{ ref: (element) => void given.push(element) }} />
  ));
  expect(given).toEqual([thumb]);
  one(".osechi-Slider-root").focus();
  await userEvent.keyboard("{ArrowRight}");
  flush();
  expect([now(), document.activeElement]).toEqual(["21", thumb]);
});

test("a slider tells its own changes only, and not those of a field inside its thumb", () => {
  const heard: unknown[] = [];
  const { one } = mounted(() => (
    <Slider thumbLabel="Volume" thumbChildren={<input />} onChange={(value) => heard.push(value)} />
  ));
  one('[role="slider"] input').dispatchEvent(new Event("change", { bubbles: true }));
  expect(heard).toEqual([]);
});
