import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, stringIn } from "../../../scripts/formal/tla-value.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { type Frames, heldFrames } from "#/spec/frames.ts";
import { createScrollIntoView, type ScrollIntoViewReturn } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { box } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { replaced } from "#/tests/support/replace.ts";

const frameMs = 100;
const targetAt = 800;

type Page = {
  hook: ScrollIntoViewReturn<HTMLElement, HTMLElement>;
  area: HTMLElement;
  calls: string[];
  frames: Frames;
  settings: { duration: number; cancelable: boolean };
};

function pageThatScrolls(duration: number): Page {
  const area = box("");
  Object.assign(area.style, { height: "200px", overflow: "auto", padding: "0" });
  const [above, target, below] = [box("", area), box("", area), box("", area)];
  above.style.height = `${targetAt - 16}px`;
  below.style.height = "2000px";
  const frames = heldFrames(replaced);
  const calls: string[] = [];
  const settings = { duration, cancelable: true };
  const hook = mount(() =>
    createScrollIntoView({
      duration: () => settings.duration,
      cancelable: () => settings.cancelable,
      onScrollFinish: () => calls.push("onScrollFinish"),
      onScrollCancel: () => calls.push("onScrollCancel"),
    }),
  );
  hook.scrollableRef(area);
  hook.targetRef(target);
  flush();
  return { hook, area, calls, frames, settings };
}

function leave({ area, frames }: Page): void {
  unmount();
  frames.restore();
  area.remove();
}

const wheel = () => window.dispatchEvent(new Event("wheel"));

type Model = Tick<boolean> & { elapsed: number; stopping: boolean; calls: string[] };

const duration = 3 * frameMs;

function expectAgreement(model: Model, { hook, calls, frames }: Page): void {
  expect([hook.scrolling(), calls, frames.waiting()]).toEqual([
    model.committed,
    model.calls,
    model.staged ? 1 : 0,
  ]);
}

const commands = [
  command<Model, Page>("scrollIntoView", (model, page) => {
    page.hook.scrollIntoView();
    Object.assign(model, { staged: true, elapsed: 0, stopping: false });
    expectAgreement(model, page);
  }),
  command<Model, Page>("cancel", (model, page) => {
    page.hook.cancel();
    model.staged = false;
    expectAgreement(model, page);
  }),
  command<Model, Page>("a wheel", (model, page) => {
    wheel();
    model.stopping ||= model.staged;
    expectAgreement(model, page);
  }),
  command<Model, Page>("a frame", (model, page) => {
    page.frames.pass(frameMs);
    if (model.staged) {
      model.elapsed += frameMs;
      if (model.stopping) model.calls.push("onScrollCancel");
      else if (model.elapsed === duration) model.calls.push("onScrollFinish");
      model.staged = !model.stopping && model.elapsed < duration;
    }
    expectAgreement(model, page);
  }),
  flushCommand<Model, Page>(expectAgreement),
];

test("for every generated sequence of calls, cancels, wheels, frames and flushes, scrolling, the callbacks and the frame it waits for are those of a plain model", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.commands(
        commands.map((each) => fc.constant(each)),
        { maxCommands: 40 },
      ),
      (sequence) => {
        const page = pageThatScrolls(duration);
        try {
          fc.modelRun(
            () => ({
              model: { staged: false, committed: false, elapsed: 0, stopping: false, calls: [] },
              real: page,
            }),
            sequence,
          );
        } finally {
          leave(page);
        }
      },
    ),
  );
});

const graph = await modelGraph("formal/scroll-into-view/ScrollIntoView.tla.ts");
const inTheModel = "the scroll into view replay";
const modelDuration = 2 * frameMs;

function take({ hook, frames, settings }: Page, { label }: GraphEdge): void {
  const steps: Readonly<Record<string, () => void>> = {
    startScroll: () => hook.scrollIntoView(),
    startAtOnce: () => {
      settings.duration = 0;
      hook.scrollIntoView();
      settings.duration = modelDuration;
    },
    nextFrame: () => frames.pass(frameMs),
    userScrolls: wheel,
    cancelScroll: () => hook.cancel(),
    switchCancelable: () => {
      settings.cancelable = !settings.cancelable;
    },
  };
  const step = steps[label];
  if (step === undefined) throw new Error(`the page takes no step ${label}.`);
  step();
}

for (const start of graph.initial) {
  const cancelable = booleanIn(start.vars.cancelable, inTheModel);
  test(
    `every step the scroll into view model takes from a scroll that is ${cancelable ? "" : "not "}cancelable at the start gives the value and the callback the model holds`,
    { tags: ["rule:restated-model-scroll-to-tied"] },
    () => {
      const steps = reachedFrom(graph, start.id).flatMap((from) =>
        (graph.out.get(from) ?? []).map((edge) => ({ from, edge })),
      );
      expect(steps).not.toEqual([]);
      for (const { from, edge } of steps) {
        const page = pageThatScrolls(modelDuration);
        page.settings.cancelable = cancelable;
        for (const step of pathBetween(graph, start.id, from)) take(page, step);
        page.calls.length = 0;
        take(page, edge);
        flush();
        const to = varsOf(graph, edge.to);
        const called = stringIn(to.called, inTheModel);
        const scrolling = stringIn(to.phase, inTheModel) !== "idle";
        expect(
          [page.hook.scrolling(), page.frames.waiting(), page.calls],
          `${edge.label} from ${keyOf(varsOf(graph, from))}`,
        ).toEqual([scrolling, scrolling ? 1 : 0, called === "none" ? [] : [called]]);
        if (called === "onScrollFinish") expect(page.area.scrollTop).toBe(targetAt);
        leave(page);
      }
    },
  );
}

test("a scroll of the page that still runs when its component goes ends there, and calls nothing", () => {
  const frames = heldFrames(replaced);
  const target = box("target");
  target.style.marginTop = "4000px";
  const calls: string[] = [];
  const { targetRef, scrollIntoView, scrolling } = mount(() =>
    createScrollIntoView({
      duration,
      onScrollFinish: () => calls.push("onScrollFinish"),
      onScrollCancel: () => calls.push("onScrollCancel"),
    }),
  );
  targetRef(target);
  flush();
  scrollIntoView();
  flush();
  const ran = scrolling();

  unmount();
  expect({ ran, calls }).toEqual({ ran: true, calls: [] });

  frames.restore();
  target.remove();
});

for (const options of [undefined, { duration: 800 }]) {
  test(`with ${options ? "a duration alone" : "no options"} a scroll runs to its end, and a wheel stops it`, () => {
    const frames = heldFrames(replaced);
    const target = box("target");
    target.style.marginTop = "4000px";
    const { targetRef, scrollIntoView, scrolling } = mount(() => createScrollIntoView(options));
    targetRef(target);
    flush();
    const shows = () => (flush(), scrolling());

    scrollIntoView();
    expect(shows()).toBe(true);
    wheel();
    frames.pass(frameMs);
    expect(shows()).toBe(false);
    scrollIntoView();
    expect(shows()).toBe(true);
    frames.pass(60_000);
    expect(shows()).toBe(false);

    frames.restore();
    target.remove();
  });
}

test("a scroll of the page starts from where the page is", () => {
  const above = box("");
  above.style.height = "3000px";
  const target = box("");
  const frames = heldFrames(replaced);
  try {
    window.scrollTo(0, 100);
    const hook = mount(() => createScrollIntoView<HTMLElement>({ duration }));
    hook.targetRef(target);
    flush();
    hook.scrollIntoView();
    expect(window.scrollY).toBe(100);
  } finally {
    unmount();
    frames.restore();
    window.scrollTo(0, 0);
  }
});
