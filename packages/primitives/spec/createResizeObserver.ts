import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  followsTheBox,
  keepsWatchingWithEqualOptions,
  measures,
  measuresDevicePixels,
  measuresPhysicalAxes,
  readsAReportWithNoBoxSizes,
  sized,
  stopsWhenDisposed,
  watchesTheNewBox,
  zerosUntilTheNextElementReports,
  zerosWithoutTheObserver,
} from "#/spec/sized.ts";
import { readOnTheServer } from "#/spec/server.ts";

function subject(env: PrimitiveBrowserEnv) {
  return {
    env,
    create: (options?: Parameters<typeof env.library.createResizeObserver>[0]) => {
      const [ref, rect] = env.library.createResizeObserver(options);
      return { ref, size: () => [rect().width, rect().height] as const };
    },
  };
}

export const createResizeObserverSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createResizeObserver.report.follows-the-box",
      says: "is all zeros until the first report, then follows the size of the box it watches",
      status: "holds",
      env: "browser",
      check: (env) => followsTheBox(subject(env)),
    },
    {
      id: "createResizeObserver.report.equal-options-keep-watching",
      says: "keeps watching, with no return to zeros, when its options run again and name the same box",
      status: "holds",
      env: "browser",
      check: (env) => keepsWatchingWithEqualOptions(subject(env)),
    },
    {
      id: "createResizeObserver.report.no-box-sizes",
      says: "takes the content size from a report that carries contentRect alone, and stays at zeros when the box asked for is the border box",
      status: "holds",
      env: "browser",
      check: (env) => readsAReportWithNoBoxSizes(subject(env)),
    },
    {
      id: "createResizeObserver.box.default",
      says: "measures the content box when its options name no box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), undefined, [120, 40]),
    },
    {
      id: "createResizeObserver.box.content-box",
      says: "measures the content box for box content-box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), { box: "content-box" }, [120, 40]),
    },
    {
      id: "createResizeObserver.box.border-box",
      says: "measures the size with padding and border for box border-box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), { box: "border-box" }, [166, 66]),
    },
    {
      id: "createResizeObserver.box.device-pixels",
      says: "measures the content box in device pixels for box device-pixel-content-box, and stays at zeros where the browser cannot watch it",
      status: "holds",
      env: "browser",
      check: (env) => measuresDevicePixels(subject(env)),
    },
    {
      id: "createResizeObserver.box.physical-axes",
      says: "gives the width and height seen on the screen in a vertical writing mode",
      status: "holds",
      env: "browser",
      check: (env) => measuresPhysicalAxes(subject(env)),
    },
    {
      id: "createResizeObserver.box.reactive-switch",
      says: "watches the new box when a live box option changes",
      status: "holds",
      env: "browser",
      check: (env) => watchesTheNewBox(subject(env)),
    },
    {
      id: "createResizeObserver.ref.zero-until-the-first-report",
      says: "is all zeros from the move of its ref to another element until that element's first report",
      status: "holds",
      env: "browser",
      check: (env) => zerosUntilTheNextElementReports(subject(env)),
    },
    {
      id: "createResizeObserver.missing-api.zeros",
      says: "stays all zeros, without throwing, where the browser has no ResizeObserver",
      status: "holds",
      env: "browser",
      check: (env) => zerosWithoutTheObserver(subject(env)),
    },
    {
      id: "createResizeObserver.lifecycle.dispose-stops-watching",
      says: "stops following the element once its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => stopsWhenDisposed(subject(env)),
    },
    {
      id: "createResizeObserver.report.position-of-the-content-box",
      says: "gives the position and edges of the content box beside the size of the box it watches",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const [ref, rect] = mount(() => library.createResizeObserver({ box: "border-box" }));
        ref(sized(120, 40));
        flush();
        await expect.poll(rect, engineWait).toEqual({
          x: 20,
          y: 10,
          width: 166,
          height: 66,
          top: 10,
          left: 20,
          bottom: 50,
          right: 140,
        });
      },
    },
    {
      id: "createResizeObserver.server.loading-value",
      says: "is all zeros on the server, where it reads no browser resource",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          see(env.library.createResizeObserver({ box: "border-box" })[1]());
        });
        expect(read).toEqual({
          touched: [],
          seen: [{ x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 }],
        });
      },
    },
  ],
};
