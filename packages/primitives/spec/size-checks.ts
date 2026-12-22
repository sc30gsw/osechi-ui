import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveEntry } from "#/spec/format.ts";

type Attached = {
  readonly ref: (element: Element) => void;
  readonly size: () => readonly [width: number, height: number];
};

type Options = ResizeObserverOptions | (() => ResizeObserverOptions) | undefined;

type Subject = {
  readonly env: PrimitiveBrowserEnv;
  readonly create: (options?: Options) => Attached;
};

export function sized(width: number, height: number): HTMLElement {
  const element = document.createElement("div");
  Object.assign(element.style, {
    boxSizing: "content-box",
    width: `${width}px`,
    height: `${height}px`,
    padding: "10px 20px",
    border: "3px solid",
  });
  document.body.append(element);
  return element;
}

function onAnElement({ env, create }: Subject, options?: Options) {
  const element = sized(120, 40);
  const { ref, size } = env.mount(() => create(options));
  const before = size();
  ref(element);
  env.flush();
  return { element, ref, size, before };
}

function framesPass(count: number): Promise<void> {
  return new Promise((resolve) => {
    const next = (left: number) => {
      if (left === 0) resolve();
      else requestAnimationFrame(() => next(left - 1));
    };
    next(count);
  });
}

async function followsItsWidth(
  { engineWait }: PrimitiveBrowserEnv,
  element: HTMLElement,
  size: Attached["size"],
): Promise<void> {
  await expect.poll(size, engineWait).toEqual([166, 66]);
  element.style.width = "150px";
  await expect.poll(size, engineWait).toEqual([196, 66]);
}

async function followsTheBox(subject: Subject): Promise<void> {
  const { element, size, before } = onAnElement(subject, { box: "border-box" });
  expect(before).toEqual([0, 0]);
  await followsItsWidth(subject.env, element, size);
}

async function measures(
  subject: Subject,
  options: ResizeObserverOptions | undefined,
  expected: readonly [number, number],
): Promise<void> {
  const { size } = onAnElement(subject, options);
  await expect.poll(size, subject.env.engineWait).toEqual(expected);
}

async function measuresPhysicalAxes(subject: Subject): Promise<void> {
  const { element, size } = onAnElement(subject, { box: "border-box" });
  element.style.writingMode = "vertical-rl";
  await followsItsWidth(subject.env, element, size);
}

async function measuresDevicePixels(subject: Subject): Promise<void> {
  const watched = "devicePixelContentBoxSize" in ResizeObserverEntry.prototype;
  const { size } = onAnElement(subject, { box: "device-pixel-content-box" });
  await framesPass(4);
  const pixels = watched ? devicePixelRatio : 0;
  await expect
    .poll(size, subject.env.engineWait)
    .toEqual([Math.round(120 * pixels), Math.round(40 * pixels)]);
}

async function watchesTheNewBox(subject: Subject): Promise<void> {
  const [box, setBox] = subject.env.createSignal<ResizeObserverBoxOptions>("border-box");
  const { size } = onAnElement(subject, () => ({ box: box() }));
  await expect.poll(size, subject.env.engineWait).toEqual([166, 66]);
  setBox("content-box");
  subject.env.flush();
  expect(size()).toEqual([0, 0]);
  await expect.poll(size, subject.env.engineWait).toEqual([120, 40]);
}

async function keepsWatchingWithEqualOptions(subject: Subject): Promise<void> {
  const [version, setVersion] = subject.env.createSignal(0);
  const runs: number[] = [];
  const { element, size } = onAnElement(subject, () => {
    runs.push(version());
    return { box: "border-box" };
  });
  await expect.poll(size, subject.env.engineWait).toEqual([166, 66]);
  setVersion(1);
  subject.env.flush();
  expect([runs.at(-1), size()]).toEqual([1, [166, 66]]);
  await followsItsWidth(subject.env, element, size);
}

async function zerosUntilTheNextElementReports(subject: Subject): Promise<void> {
  const { ref, size } = onAnElement(subject, { box: "content-box" });
  await expect.poll(size, subject.env.engineWait).toEqual([120, 40]);
  ref(sized(80, 30));
  subject.env.flush();
  expect(size()).toEqual([0, 0]);
  await expect.poll(size, subject.env.engineWait).toEqual([80, 30]);
}

function zerosWithoutTheObserver(subject: Subject): void {
  const restore = subject.env.replaced(window, "ResizeObserver", undefined);
  try {
    expect(onAnElement(subject).size()).toEqual([0, 0]);
  } finally {
    restore();
  }
}

type Report = Pick<ResizeObserverEntry, "target" | "contentRect">;

class ReportsContentRectOnly {
  readonly #deliver: (entries: Report[]) => void;

  constructor(deliver: (entries: Report[]) => void) {
    this.#deliver = deliver;
  }

  observe(target: Element): void {
    this.#deliver([{ target, contentRect: new DOMRect(20, 10, 120, 40) }]);
  }

  unobserve(): void {}

  disconnect(): void {}
}

async function readsAReportWithNoBoxSizes(subject: Subject): Promise<void> {
  const restore = subject.env.replaced(
    window,
    "ResizeObserver",
    ReportsContentRectOnly as unknown as typeof ResizeObserver,
  );
  try {
    const content = onAnElement(subject);
    const border = onAnElement(subject, { box: "border-box" });
    await expect.poll(content.size, subject.env.engineWait).toEqual([120, 40]);
    expect(border.size()).toEqual([0, 0]);
  } finally {
    restore();
  }
}

async function stopsWhenDisposed(subject: Subject): Promise<void> {
  const { element, size } = onAnElement(subject, { box: "content-box" });
  await expect.poll(size, subject.env.engineWait).toEqual([120, 40]);
  subject.env.unmount();
  const kept = size();
  const seen: number[] = [];
  const control = new ResizeObserver(([entry]) => {
    seen.push(entry.contentRect.width);
  });
  control.observe(element);
  element.style.width = "150px";
  await subject.env.witnessed(seen, (widths) => widths.includes(150), "the resize");
  control.disconnect();
  await framesPass(2);
  expect(size()).toEqual(kept);
}

export function sizedEntries({
  unit,
  create,
}: {
  unit: string;
  create: (library: PrimitiveBrowserEnv["library"], options?: Options) => Attached;
}): readonly PrimitiveEntry[] {
  const subject = (env: PrimitiveBrowserEnv): Subject => ({
    env,
    create: (options) => create(env.library, options),
  });
  return [
    {
      id: `${unit}.report.follows-the-box`,
      says: "is all zeros until the first report, then follows the size of the box it watches",
      status: "holds",
      env: "browser",
      check: (env) => followsTheBox(subject(env)),
    },
    {
      id: `${unit}.report.equal-options-keep-watching`,
      says: "keeps watching, with no return to zeros, when its options run again and name the same box",
      status: "holds",
      env: "browser",
      check: (env) => keepsWatchingWithEqualOptions(subject(env)),
    },
    {
      id: `${unit}.report.no-box-sizes`,
      says: "takes the content size from a report that carries contentRect alone, and stays at zeros when the box asked for is the border box",
      status: "holds",
      env: "browser",
      check: (env) => readsAReportWithNoBoxSizes(subject(env)),
    },
    {
      id: `${unit}.box.default`,
      says: "measures the content box when its options name no box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), undefined, [120, 40]),
    },
    {
      id: `${unit}.box.content-box`,
      says: "measures the content box for box content-box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), { box: "content-box" }, [120, 40]),
    },
    {
      id: `${unit}.box.border-box`,
      says: "measures the size with padding and border for box border-box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), { box: "border-box" }, [166, 66]),
    },
    {
      id: `${unit}.box.device-pixels`,
      says: "measures the content box in device pixels for box device-pixel-content-box, and stays at zeros where the browser cannot watch it",
      status: "holds",
      env: "browser",
      check: (env) => measuresDevicePixels(subject(env)),
    },
    {
      id: `${unit}.box.physical-axes`,
      says: "gives the width and height seen on the screen in a vertical writing mode",
      status: "holds",
      env: "browser",
      check: (env) => measuresPhysicalAxes(subject(env)),
    },
    {
      id: `${unit}.box.reactive-switch`,
      says: "watches the new box when a live box option changes",
      status: "holds",
      env: "browser",
      check: (env) => watchesTheNewBox(subject(env)),
    },
    {
      id: `${unit}.ref.zero-until-the-first-report`,
      says: "is all zeros from the move of its ref to another element until that element's first report",
      status: "holds",
      env: "browser",
      check: (env) => zerosUntilTheNextElementReports(subject(env)),
    },
    {
      id: `${unit}.missing-api.zeros`,
      says: "stays all zeros, without throwing, where the browser has no ResizeObserver",
      status: "holds",
      env: "browser",
      check: (env) => zerosWithoutTheObserver(subject(env)),
    },
    {
      id: `${unit}.lifecycle.dispose-stops-watching`,
      says: "stops following the element once its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => stopsWhenDisposed(subject(env)),
    },
  ];
}
