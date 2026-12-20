import { expect, test } from "vite-plus/test";
import { stopAfter } from "#/src/transition-stop.ts";

const live = { alive: true, keeps: false, stopped: false };
const stopped = { alive: true, keeps: false, stopped: true };

test(
  "a change on the server leaves the transition stop as it was",
  { tags: ["rule:restated-model-transition-stop-tied"] },
  () => {
    expect(stopAfter(live, "serverChange")).toEqual(live);
    expect(stopAfter(stopped, "serverChange")).toEqual(stopped);
    expect(stopAfter({ alive: false, keeps: false, stopped: false }, "serverChange")).toEqual({
      alive: false,
      keeps: false,
      stopped: false,
    });
  },
);

test(
  "a change on the page still turns the transitions off for a live component that does not keep them",
  { tags: ["rule:restated-model-transition-stop-tied"] },
  () => {
    expect(stopAfter(live, "change")).toEqual(stopped);
  },
);
