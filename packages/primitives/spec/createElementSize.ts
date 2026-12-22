import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  followsTheBox,
  keepsWatchingWithEqualOptions,
  measures,
  measuresDevicePixels,
  measuresPhysicalAxes,
  readsAReportWithNoBoxSizes,
  stopsWhenDisposed,
  watchesTheNewBox,
  zerosUntilTheNextElementReports,
  zerosWithoutTheObserver,
} from "#/spec/sized.ts";
import { readOnTheServer } from "#/spec/server.ts";

function subject(env: PrimitiveBrowserEnv) {
  return {
    env,
    create: (options?: Parameters<typeof env.library.createElementSize>[0]) => {
      const { ref, width, height } = env.library.createElementSize(options);
      return { ref, size: () => [width(), height()] as const };
    },
  };
}

export const createElementSizeSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createElementSize.report.follows-the-box",
      says: "is all zeros until the first report, then follows the size of the box it watches",
      status: "holds",
      env: "browser",
      check: (env) => followsTheBox(subject(env)),
    },
    {
      id: "createElementSize.report.equal-options-keep-watching",
      says: "keeps watching, with no return to zeros, when its options run again and name the same box",
      status: "holds",
      env: "browser",
      check: (env) => keepsWatchingWithEqualOptions(subject(env)),
    },
    {
      id: "createElementSize.report.no-box-sizes",
      says: "takes the content size from a report that carries contentRect alone, and stays at zeros when the box asked for is the border box",
      status: "holds",
      env: "browser",
      check: (env) => readsAReportWithNoBoxSizes(subject(env)),
    },
    {
      id: "createElementSize.box.default",
      says: "measures the content box when its options name no box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), undefined, [120, 40]),
    },
    {
      id: "createElementSize.box.content-box",
      says: "measures the content box for box content-box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), { box: "content-box" }, [120, 40]),
    },
    {
      id: "createElementSize.box.border-box",
      says: "measures the size with padding and border for box border-box",
      status: "holds",
      env: "browser",
      check: (env) => measures(subject(env), { box: "border-box" }, [166, 66]),
    },
    {
      id: "createElementSize.box.device-pixels",
      says: "measures the content box in device pixels for box device-pixel-content-box, and stays at zeros where the browser cannot watch it",
      status: "holds",
      env: "browser",
      check: (env) => measuresDevicePixels(subject(env)),
    },
    {
      id: "createElementSize.box.physical-axes",
      says: "gives the width and height seen on the screen in a vertical writing mode",
      status: "holds",
      env: "browser",
      check: (env) => measuresPhysicalAxes(subject(env)),
    },
    {
      id: "createElementSize.box.reactive-switch",
      says: "watches the new box when a live box option changes",
      status: "holds",
      env: "browser",
      check: (env) => watchesTheNewBox(subject(env)),
    },
    {
      id: "createElementSize.ref.zero-until-the-first-report",
      says: "is all zeros from the move of its ref to another element until that element's first report",
      status: "holds",
      env: "browser",
      check: (env) => zerosUntilTheNextElementReports(subject(env)),
    },
    {
      id: "createElementSize.missing-api.zeros",
      says: "stays all zeros, without throwing, where the browser has no ResizeObserver",
      status: "holds",
      env: "browser",
      check: (env) => zerosWithoutTheObserver(subject(env)),
    },
    {
      id: "createElementSize.lifecycle.dispose-stops-watching",
      says: "stops following the element once its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => stopsWhenDisposed(subject(env)),
    },
    {
      id: "createElementSize.server.loading-value",
      says: "is all zeros on the server, where it reads no browser resource",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { width, height } = env.library.createElementSize({ box: "border-box" });
          see(width(), height());
        });
        expect(read).toEqual({ touched: [], seen: [0, 0] });
      },
    },
  ],
};
